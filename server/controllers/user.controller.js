import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import User from "../models/user.model.js";
import AccountDeletionReason from "../models/accountDeletionReason.model.js";
import ServiceOffering from '../models/serviceOffering.model.js';
import crypto from "crypto";
import {
    S3_FOLDERS,
    deleteS3AssetByUrl,
    uploadBufferToS3,
} from "../utils/s3Upload.js";
import { sendPasswordResetEmail, sendSecretaryNewSignupEmail } from "../utils/email.js";
import { getFrontendBase } from "../utils/frontendUrl.js";
import { normalizeCommunName, isValidCommunName } from "../utils/communName.js";
import { normalizeFeatureToggles } from "../utils/featureToggles.js";
import {
    DEFAULT_EVENT_TYPE,
    getCommunityEventToggles,
    getEnabledEventTypes,
    isEventTypeEnabled,
    normalizeEventToggles,
    parseEventType,
} from "../utils/eventToggles.js";
import { sendPhoneOtp, verifyPhoneOtp, normalizePhoneDigits } from "../utils/twilio.js";
import Broadcast from "../models/broadcast.model.js";
import CommunityEvent from "../models/communityEvent.model.js";
import { validateEventExpiry } from "../utils/communityEvents.js";
import { buildAttachmentsFromRequest, deleteEventAttachments } from "../utils/eventAttachments.js";
import {
    notifySecretaryNewRegistration,
    notifyCommunityMembers,
} from "../utils/webPush.js";
import { JWT_EXPIRES_IN, setAuthCookie, clearAuthCookies } from "../utils/authCookie.js";
import { deleteCustomerOrProviderAccount } from "../utils/deleteUserAccount.js";

/**
 * Community directory for members (customer/provider): list approved active members by flat number.
 * @route GET /api/user/community-directory
 * @access Private
 */
const listCommunityDirectory = async (req, res) => {
    try {
        const communityHandle = req.user?.communityCommunName
            ? String(req.user.communityCommunName).trim().toLowerCase()
            : "";

        if (!communityHandle) {
            return res.status(200).json({
                success: true,
                data: { members: [], needsCommunity: true, communityCommunName: null },
            });
        }

        const members = await User.find({
            communityCommunName: communityHandle,
            role: { $nin: ["admin", "secretary"] },
            isActive: { $ne: false },
            $or: [{ accountStatus: { $exists: false } }, { accountStatus: "approved" }],
        })
            .select(
                "firstName lastName email phoneNumber role profileImage flatNumber communityCommunName addressLine1 addressLine2 city state zip createdAt"
            )
            .lean();

        const fullName = (m) =>
            `${m?.firstName || ""} ${m?.lastName || ""}`.trim();

        members.sort((a, b) => {
            return fullName(a).localeCompare(fullName(b), undefined, {
                sensitivity: "base",
            });
        });

        return res.status(200).json({
            success: true,
            data: { members, needsCommunity: false, communityCommunName: communityHandle },
        });
    } catch (error) {
        console.error("listCommunityDirectory:", error.message);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

// Helper function to generate a token and set the cookie.
const generateToken = (userId, res) => {
    const token = jwt.sign({ userId }, process.env.JWT_SECRET, {
        expiresIn: JWT_EXPIRES_IN,
    });
    setAuthCookie(res, token);
};

const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;
        if (!email) {
            return res.status(400).json({ success: false, message: "Email is required." });
        }

        const normalizedEmail = String(email).trim().toLowerCase();
        const user = await User.findOne({ email: normalizedEmail });
        // Always return success to avoid email enumeration
        if (!user) {
            return res.status(200).json({
                success: true,
                message: "If this email exists, we have sent a password reset link.",
            });
        }

        const rawToken = crypto.randomBytes(32).toString("hex");
        const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
        user.resetPasswordToken = tokenHash;
        user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes
        await user.save();

        const frontendBase = getFrontendBase();
        const resetUrl = `${frontendBase}/reset-password/${rawToken}`;
        try {
            await sendPasswordResetEmail({ toEmail: user.email, resetUrl });
        } catch (mailError) {
            console.error("Password reset email failed:", mailError?.message || mailError);
        }

        return res.status(200).json({
            success: true,
            message: "If this email exists, we have sent a password reset link.",
        });
    } catch (error) {
        console.error("Error in forgotPassword:", error.message);
        return res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
    }
};

const resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { newPassword } = req.body;

        if (!token) {
            return res.status(400).json({ success: false, message: "Reset token is required." });
        }
        if (!newPassword) {
            return res.status(400).json({ success: false, message: "New password is required." });
        }
        if (String(newPassword).length < 8) {
            return res.status(400).json({ success: false, message: "Password should be at least 8 characters" });
        }

        const tokenHash = crypto.createHash("sha256").update(String(token)).digest("hex");
        const user = await User.findOne({
            resetPasswordToken: tokenHash,
            resetPasswordExpires: { $gt: new Date() },
        });

        if (!user) {
            return res.status(400).json({ success: false, message: "Invalid or expired reset link." });
        }

        const hashedPassword = await bcrypt.hash(String(newPassword), 10);
        user.password = hashedPassword;
        user.passwordChangedAt = new Date();
        user.resetPasswordToken = "";
        user.resetPasswordExpires = null;
        await user.save();

        return res.status(200).json({ success: true, message: "Password reset successfully. Please login." });
    } catch (error) {
        console.error("Error in resetPassword:", error.message);
        return res.status(500).json({ success: false, message: "Something went wrong. Please try again." });
    }
};

const listSignupCommunities = async (req, res) => {
    try {
        const secretaries = await User.find({
            role: "secretary",
            isActive: true,
            communName: { $exists: true, $nin: [null, ""] },
        })
            .select("communName firstName lastName")
            .sort({ communName: 1 })
            .lean();

        const communities = secretaries.map((s) => ({
            communName: s.communName,
            label: [s.firstName, s.lastName].filter(Boolean).join(" ").trim() || s.communName,
        }));

        return res.status(200).json({
            success: true,
            data: { communities },
        });
    } catch (error) {
        console.error("listSignupCommunities:", error.message);
        return res.status(500).json({ success: false, message: "Could not load Commun communities." });
    }
};

const sendSignupOtp = async (req, res) => {
    try {
        const phoneDigits = normalizePhoneDigits(req.body?.phoneNumber);
        if (phoneDigits.length !== 10) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 10-digit phone number.",
            });
        }

        const existing = await User.findOne({ phoneNumber: phoneDigits });
        if (existing) {
            return res.status(409).json({
                success: false,
                message: "This phone number is already registered.",
            });
        }

        await sendPhoneOtp(phoneDigits);

        return res.status(200).json({
            success: true,
            message: "OTP sent to your phone.",
        });
    } catch (error) {
        console.error("sendSignupOtp:", error?.message || error);
        return res.status(500).json({
            success: false,
            message: "Could not send OTP. Please try again.",
        });
    }
};

const verifySignupOtp = async (req, res) => {
    try {
        const phoneDigits = normalizePhoneDigits(req.body?.phoneNumber);
        const code = String(req.body?.code || "").trim();

        if (phoneDigits.length !== 10) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 10-digit phone number.",
            });
        }
        if (!code || code.length < 4) {
            return res.status(400).json({
                success: false,
                message: "Enter the OTP sent to your phone.",
            });
        }

        const approved = await verifyPhoneOtp(phoneDigits, code);
        if (!approved) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired OTP.",
            });
        }

        const existing = await User.findOne({ phoneNumber: phoneDigits });
        if (existing) {
            return res.status(409).json({
                success: false,
                message: "This phone number is already registered.",
            });
        }

        const placeholderPassword = crypto.randomBytes(24).toString("hex");
        const hashedPassword = await bcrypt.hash(placeholderPassword, 10);
        const user = await User.create({
            firstName: "Member",
            lastName: phoneDigits.slice(-4),
            email: `u${phoneDigits}@phone.commun.in`,
            password: hashedPassword,
            phoneNumber: phoneDigits,
            communityCommunName: "",
            accountStatus: "approved",
            role: "customer",
            flatNumber: "",
            isPublicMember: true,
            profileCompleted: false,
            profilePromptSkipCount: 0,
        });

        generateToken(user._id, res);
        user.password = undefined;

        return res.status(201).json({
            success: true,
            message: "Account created. Please complete your profile.",
            needsProfileCompletion: true,
            user,
        });
    } catch (error) {
        console.error("verifySignupOtp:", error?.message || error);
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This phone number is already registered.",
            });
        }
        return res.status(500).json({
            success: false,
            message: "Could not verify OTP. Please try again.",
        });
    }
};

const findUserByPhoneDigits = async (phoneDigits) => {
    return User.findOne({ phoneNumber: phoneDigits });
};

const sendLoginOtp = async (req, res) => {
    try {
        const phoneDigits = normalizePhoneDigits(req.body?.phoneNumber);
        if (phoneDigits.length !== 10) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 10-digit phone number.",
            });
        }

        const user = await findUserByPhoneDigits(phoneDigits);
        if (!user) {
            return res.status(404).json({
                success: false,
                code: "PHONE_NOT_REGISTERED",
                message: "No account found with this phone number. Please sign up first.",
            });
        }

        if (user.isActive === false) {
            return res.status(403).json({
                success: false,
                message: "Your account is deactivated. Please contact admin.",
            });
        }

        await sendPhoneOtp(phoneDigits);

        return res.status(200).json({
            success: true,
            message: "OTP sent to your phone.",
        });
    } catch (error) {
        console.error("sendLoginOtp:", error?.message || error);
        return res.status(500).json({
            success: false,
            message: "Could not send OTP. Please try again.",
        });
    }
};

const verifyLoginOtp = async (req, res) => {
    try {
        const phoneDigits = normalizePhoneDigits(req.body?.phoneNumber);
        const code = String(req.body?.code || "").trim();

        if (phoneDigits.length !== 10) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 10-digit phone number.",
            });
        }
        if (!code || code.length < 4) {
            return res.status(400).json({
                success: false,
                message: "Enter the OTP sent to your phone.",
            });
        }

        const approved = await verifyPhoneOtp(phoneDigits, code);
        if (!approved) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired OTP.",
            });
        }

        const user = await findUserByPhoneDigits(phoneDigits);
        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired OTP.",
            });
        }

        if (user.isActive === false) {
            return res.status(403).json({
                success: false,
                message: "Your account is deactivated. Please contact admin.",
            });
        }

        generateToken(user._id, res);
        user.password = undefined;

        return res.status(200).json({
            success: true,
            message: "Logged in successfully.",
            user,
        });
    } catch (error) {
        console.error("verifyLoginOtp:", error?.message || error);
        return res.status(500).json({
            success: false,
            message: "Could not verify OTP. Please try again.",
        });
    }
};

const register = async (req, res) => {
    const {
        firstName,
        lastName,
        email,
        password,
        phoneNumber,
        phoneVerificationToken,
        addressLine1,
        flatNumber,
        addressLine2,
        city,
        state,
        zip,
        communityCommunName,
        communName,
        requestedCommunityName,
        otherCommunityName,
    } = req.body;
    try {
        const phoneDigits = normalizePhoneDigits(phoneNumber);
        if (phoneDigits.length !== 10) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid 10-digit phone number.",
            });
        }

        if (!phoneVerificationToken) {
            return res.status(400).json({
                success: false,
                message: "Please verify your phone number with OTP before signing up.",
            });
        }

        let verifiedPhonePayload;
        try {
            verifiedPhonePayload = jwt.verify(phoneVerificationToken, process.env.JWT_SECRET);
        } catch {
            return res.status(400).json({
                success: false,
                message: "Phone verification expired. Please verify your number again.",
            });
        }

        if (
            verifiedPhonePayload?.purpose !== "signup" ||
            normalizePhoneDigits(verifiedPhonePayload?.phoneNumber) !== phoneDigits
        ) {
            return res.status(400).json({
                success: false,
                message: "Phone verification does not match. Please verify again.",
            });
        }

        const flatNo = String(flatNumber || addressLine1 || "").trim();
        const rawOtherCommunity = String(
            requestedCommunityName || otherCommunityName || ""
        ).trim();
        const isOtherCommunity =
            String(communityCommunName || "").trim().toLowerCase() === "__other__" ||
            (!communityCommunName && rawOtherCommunity);

        const rawCommunity = isOtherCommunity
            ? ""
            : communityCommunName !== undefined &&
                communityCommunName !== null &&
                String(communityCommunName).trim() !== ""
              ? communityCommunName
              : communName;

        if (!firstName || !lastName || !email || !password || !phoneDigits) {
            return res.status(400).json({
                success: false,
                message: "All required fields must be provided.",
            });
        }

        if (!flatNo) {
            return res.status(400).json({
                success: false,
                message: "Flat number is required.",
            });
        }

        if (!isOtherCommunity && (rawCommunity === undefined || rawCommunity === null || String(rawCommunity).trim() === "")) {
            return res.status(400).json({
                success: false,
                message: "Please select your Commun community.",
            });
        }

        if (isOtherCommunity && !rawOtherCommunity) {
            return res.status(400).json({
                success: false,
                message: "Please enter your community name.",
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password should be at least 8 characters"
            });
        }

        const emailNorm = String(email).trim().toLowerCase();
        const isPresent = await User.findOne({ email: emailNorm });
        if (isPresent) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered"
            });
        }

        const phoneTaken = await User.findOne({ phoneNumber: phoneDigits });
        if (phoneTaken) {
            return res.status(409).json({
                success: false,
                message: "This phone number is already registered.",
            });
        }

        let cn = "";
        let secretaryForCommunity = null;

        if (isOtherCommunity) {
            cn = "";
        } else {
            cn = normalizeCommunName(rawCommunity);
            if (!isValidCommunName(cn)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid Commun community selection.",
                });
            }

            secretaryForCommunity = await User.findOne({
                role: "secretary",
                isActive: true,
                communName: cn,
            });
            if (!secretaryForCommunity) {
                return res.status(400).json({
                    success: false,
                    message: "Please choose a valid Commun community from the list.",
                });
            }
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        
        const userPayload = {
            firstName: String(firstName).trim(),
            lastName: String(lastName).trim(),
            email: emailNorm,
            password: hashedPassword,
            phoneNumber: phoneDigits,
            communityCommunName: cn,
            accountStatus: isOtherCommunity ? "approved" : "pending",
            role: "customer",
            flatNumber: flatNo,
            addressLine1: flatNumber ? String(addressLine1 || "").trim() : "",
            isPublicMember: isOtherCommunity,
            profileCompleted: true,
        };

        if (isOtherCommunity) {
            userPayload.requestedCommunityName = rawOtherCommunity;
        }

        if (addressLine2) userPayload.addressLine2 = String(addressLine2).trim();
        if (city) userPayload.city = String(city).trim();
        if (state) userPayload.state = String(state).trim();
        if (zip) userPayload.zip = String(zip).trim();

        const user = await User.create(userPayload);

        try {
            if (secretaryForCommunity?.email) {
                const memberName = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
                const mailResult = await sendSecretaryNewSignupEmail({
                    toEmail: String(secretaryForCommunity.email).trim().toLowerCase(),
                    communityCommunName: cn,
                    memberName: memberName || "New member",
                    memberEmail: user.email,
                    memberPhone: user.phoneNumber,
                });
                if (!mailResult?.sent) {
                    console.error(
                        "Secretary signup notification was not sent:",
                        mailResult?.reason || "unknown",
                        "to=",
                        secretaryForCommunity.email
                    );
                }
            } else {
                console.error("Secretary signup notification skipped — secretary has no email.", {
                    communName: cn,
                });
            }
        } catch (mailError) {
            console.error("Secretary signup notification email failed:", mailError?.message || mailError);
        }

        if (!isOtherCommunity && secretaryForCommunity) {
            try {
                const memberName = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
                await notifySecretaryNewRegistration({
                    communityCommunName: cn,
                    memberName: memberName || "New member",
                });
            } catch (pushError) {
                console.error("Secretary signup push failed:", pushError?.message || pushError);
            }
        }

        generateToken(user._id, res);
        user.password = undefined;

        return res.status(201).json({
            success: true,
            message: isOtherCommunity
                ? "Account created. Welcome to CommuN!"
                : "Account created. A secretary will review your registration shortly.",
            user
        });
    } catch (error) {
        console.error("Error while registering the User", error);
        if (error.code === 11000) {
            const field = error.keyPattern?.email ? "email" : error.keyPattern?.communName ? "Commun name" : "field";
            return res.status(409).json({
                success: false,
                message: `That ${field} is already in use.`,
            });
        }
        return res.status(500).json({
            success: false,
            message: "Something went wrong. Please try again.",
        });
    }
};

const INVALID_LOGIN_MESSAGE = "Email or password is incorrect";
const LOGIN_TIMING_PAD_HASH = "$2b$10$Xp2rzoH7OF0L0D.VYp4zGOfImtEW532q4uGzI2VITmvy5aHTrn4YW";

const login = async (req, res) => {
    const { email, password } = req.body;
    try {
        if (!email || !password) {
            return res.status(400).json({ success: false, message: "All fields are required" });
        }

        const user = await User.findOne({ email: String(email).trim().toLowerCase() });
        if (!user) {
            await bcrypt.compare(String(password), LOGIN_TIMING_PAD_HASH);
            return res.status(401).json({ success: false, message: INVALID_LOGIN_MESSAGE });
        }

        const isCorrectPassword = await bcrypt.compare(password, user.password);
        if (!isCorrectPassword) {
            return res.status(401).json({ success: false, message: INVALID_LOGIN_MESSAGE });
        }

        if (user.isActive === false) {
            return res.status(403).json({
                success: false,
                message: "Your account is deactivated. Please contact admin."
            });
        }

        generateToken(user._id, res);
        user.password = undefined;

        return res.status(200).json({
            success: true,
            message: "User logged in successfully",
            user
        });
    } catch (error) {
        console.error("Error while logging in the user", error);
        return res.status(500).json({
            success: false,
            message: "Something went wrong. Please try again.",
        });
    }
};

const logout = (req, res) => {
    try {
        clearAuthCookies(res);
        res.status(200).json({
            success: true,
            message: "User logged out successfully",
        });
    } catch (error) {
        console.error("Error during logout:", error.message);
        return res.status(500).json({
            success: false,
            message: "Something went wrong. Please try again.",
        });
    }
};

const checkAuth = (req, res) => {
    const user = req.user; // This comes from your authentication middleware
    try {
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User not authenticated",
                user: null
            });
        }
        return res.status(200).json({
            success: true,
            message: "User is authenticated",
            user
        });
    } catch (error) {
        console.error("Error in checkAuth:", error.message);
        return res.status(500).json({
            success: false,
            message: "Something went wrong. Please try again.",
        });
    }
};

/**
 * @route POST /api/user/join-community
 * Public members (Other signup) can request to join a listed Commun community.
 */
const joinCommunity = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }

        if (!user.isPublicMember) {
            return res.status(400).json({
                success: false,
                message: "Your account is already linked to a Commun community.",
            });
        }

        const { communityCommunName } = req.body || {};
        if (!communityCommunName || String(communityCommunName).trim() === "") {
            return res.status(400).json({
                success: false,
                message: "Please select a Commun community.",
            });
        }

        const cn = normalizeCommunName(communityCommunName);
        if (!isValidCommunName(cn)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Commun community selection.",
            });
        }

        const secretaryForCommunity = await User.findOne({
            role: "secretary",
            isActive: true,
            communName: cn,
        });
        if (!secretaryForCommunity) {
            return res.status(400).json({
                success: false,
                message: "Please choose a valid Commun community from the list.",
            });
        }

        user.communityCommunName = cn;
        user.isPublicMember = false;
        // Approved providers stay live; joining a community only scopes their services.
        // Public customers still need secretary approval to join a listed community.
        if (user.role === "provider" && (user.accountStatus || "approved") === "approved") {
            user.accountStatus = "approved";
        } else {
            user.accountStatus = "pending";
        }
        await user.save();

        try {
            if (secretaryForCommunity?.email && user.accountStatus === "pending") {
                const memberName = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
                const mailResult = await sendSecretaryNewSignupEmail({
                    toEmail: String(secretaryForCommunity.email).trim().toLowerCase(),
                    communityCommunName: cn,
                    memberName: memberName || "New member",
                    memberEmail: user.email,
                    memberPhone: user.phoneNumber,
                });
                if (!mailResult?.sent) {
                    console.error(
                        "Secretary join-community notification was not sent:",
                        mailResult?.reason || "unknown",
                        "to=",
                        secretaryForCommunity.email
                    );
                }
            } else if (user.accountStatus === "pending") {
                console.error("Secretary join-community notification skipped — secretary has no email.", {
                    communName: cn,
                });
            }
        } catch (mailError) {
            console.error("Secretary join-community notification failed:", mailError?.message || mailError);
        }

        if (user.accountStatus === "pending") {
            try {
                const memberName = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
                await notifySecretaryNewRegistration({
                    communityCommunName: cn,
                    memberName: memberName || "New member",
                });
            } catch (pushError) {
                console.error("Secretary join-community push failed:", pushError?.message || pushError);
            }
        }

        user.password = undefined;

        const joinedAsApprovedProvider =
            user.role === "provider" && (user.accountStatus || "approved") === "approved";

        return res.status(200).json({
            success: true,
            message: joinedAsApprovedProvider
                ? "Community linked. Your services are now available in this community."
                : "Join request submitted. A secretary will review your registration shortly.",
            user,
        });
    } catch (error) {
        console.error("joinCommunity:", error.message);
        return res.status(500).json({
            success: false,
            message: "Could not join community.",
        });
    }
};

const completeProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }
        if (user.profileCompleted) {
            return res.status(400).json({
                success: false,
                message: "Your profile is already complete.",
            });
        }

        const {
            firstName,
            lastName,
            email,
            password,
            flatNumber,
            communityCommunName,
            requestedCommunityName,
            otherCommunityName,
        } = req.body || {};

        const flatNo = String(flatNumber || "").trim();
        const rawOtherCommunity = String(requestedCommunityName || otherCommunityName || "").trim();
        const isOtherCommunity =
            String(communityCommunName || "").trim().toLowerCase() === "__other__" ||
            (!communityCommunName && rawOtherCommunity);

        if (!String(firstName || "").trim() || !String(lastName || "").trim() || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email, and password are required.",
            });
        }
        if (!flatNo) {
            return res.status(400).json({ success: false, message: "Flat number is required." });
        }
        if (!isOtherCommunity && !String(communityCommunName || "").trim()) {
            return res.status(400).json({
                success: false,
                message: "Please select your Commun community.",
            });
        }
        if (isOtherCommunity && !rawOtherCommunity) {
            return res.status(400).json({
                success: false,
                message: "Please enter your community name.",
            });
        }
        if (String(password).length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password should be at least 8 characters",
            });
        }

        const emailNorm = String(email).trim().toLowerCase();
        const emailTaken = await User.findOne({ email: emailNorm, _id: { $ne: user._id } });
        if (emailTaken) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered",
            });
        }

        let cn = "";
        let secretaryForCommunity = null;
        if (!isOtherCommunity) {
            cn = normalizeCommunName(communityCommunName);
            if (!isValidCommunName(cn)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid Commun community selection.",
                });
            }
            secretaryForCommunity = await User.findOne({
                role: "secretary",
                isActive: true,
                communName: cn,
            });
            if (!secretaryForCommunity) {
                return res.status(400).json({
                    success: false,
                    message: "Please choose a valid Commun community from the list.",
                });
            }
        }

        user.firstName = String(firstName).trim();
        user.lastName = String(lastName).trim();
        user.email = emailNorm;
        user.password = await bcrypt.hash(String(password), 10);
        user.passwordChangedAt = new Date();
        user.flatNumber = flatNo;
        user.communityCommunName = cn;
        user.isPublicMember = isOtherCommunity;
        user.accountStatus = isOtherCommunity ? "approved" : "pending";
        user.requestedCommunityName = isOtherCommunity ? rawOtherCommunity : "";
        user.profileCompleted = true;
        user.profilePromptSkipCount = 0;
        await user.save();

        generateToken(user._id, res);

        if (!isOtherCommunity && secretaryForCommunity?.email) {
            try {
                const memberName = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
                await sendSecretaryNewSignupEmail({
                    toEmail: String(secretaryForCommunity.email).trim().toLowerCase(),
                    communityCommunName: cn,
                    memberName: memberName || "New member",
                    memberEmail: user.email,
                    memberPhone: user.phoneNumber,
                });
            } catch (mailError) {
                console.error("Secretary signup notification email failed:", mailError?.message || mailError);
            }
            try {
                const memberName = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
                await notifySecretaryNewRegistration({
                    communityCommunName: cn,
                    memberName: memberName || "New member",
                });
            } catch (pushError) {
                console.error("Secretary signup push failed:", pushError?.message || pushError);
            }
        }

        user.password = undefined;
        return res.status(200).json({
            success: true,
            message: isOtherCommunity
                ? "Profile saved. Welcome to CommuN!"
                : "Profile saved. A secretary will review your registration shortly.",
            user,
        });
    } catch (error) {
        console.error("completeProfile:", error?.message || error);
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "That email is already in use.",
            });
        }
        return res.status(500).json({
            success: false,
            message: "Could not save your profile. Please try again.",
        });
    }
};

// --- Controller to Update User Profile ---
const updateUserProfile = async (req, res) => {
    try {
        const { firstName, lastName, phoneNumber, flatNumber, addressLine1, addressLine2, city, state, zip } = req.body;
        const userId = req.user._id; // From your auth middleware

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        // Update text fields if they were provided
        if (firstName !== undefined) user.firstName = firstName;
        if (lastName !== undefined) user.lastName = lastName;
        if (phoneNumber !== undefined) user.phoneNumber = phoneNumber;
        if (flatNumber !== undefined) user.flatNumber = String(flatNumber).trim();
        if (addressLine1 !== undefined) user.addressLine1 = addressLine1;
        if (addressLine2 !== undefined) user.addressLine2 = addressLine2;
        if (city !== undefined) user.city = city;
        if (state !== undefined) user.state = state;
        if (zip !== undefined) user.zip = zip;

        // Handle profile image - prioritize new upload over removal
        // Check for and upload new profile image first
        // req.file comes from multer's upload.single('profileImage')
        if (req.file) {
            if (user.profileImage) {
                await deleteS3AssetByUrl(user.profileImage);
            }
            const { url: imageUrl } = await uploadBufferToS3(
                req.file,
                S3_FOLDERS.PROFILE
            );
            user.profileImage = imageUrl;
        }
        // Handle profile image removal (only if no new file was uploaded)
        else if (req.body.removeProfileImage === 'true' || req.body.removeProfileImage === true) {
            if (user.profileImage) {
                await deleteS3AssetByUrl(user.profileImage);
            }
            user.profileImage = '';
        }

        // Save all changes to the database
        const updatedUser = await user.save();

        updatedUser.password = undefined; // Don't send password back

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: updatedUser
        });

    } catch (error) {
        console.error("Error in updateUserProfile:", error.message);
        return res.status(500).json({
            success: false,
            message: "Something went wrong. Please try again.",
        });
    }
};

// --- Controller to Change Password ---
const changePassword = async (req, res) => {
    try {
        const userId = req.user._id;
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: "Current password and new password are required"
            });
        }

        if (String(newPassword).length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password should be at least 8 characters"
            });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const isCorrectPassword = await bcrypt.compare(
            String(currentPassword),
            String(user.password || "")
        );
        if (!isCorrectPassword) {
            return res.status(400).json({
                success: false,
                message: "Current password is incorrect"
            });
        }

        const hashedPassword = await bcrypt.hash(String(newPassword), 10);
        user.password = hashedPassword;
        user.passwordChangedAt = new Date();
        await user.save();
        generateToken(user._id, res);

        return res.status(200).json({
            success: true,
            message: "Password updated successfully"
        });
    } catch (error) {
        console.error("Error in changePassword:", error.message);
        return res.status(500).json({
            success: false,
            message: "Something went wrong. Please try again.",
        });
    }
};

const skipProfilePrompt = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found." });
        }
        if (user.profileCompleted) {
            return res.status(200).json({
                success: true,
                profilePromptSkipCount: 0,
                mustCompleteProfile: false,
                user,
            });
        }

        const currentCount = Number(user.profilePromptSkipCount) || 0;
        user.profilePromptSkipCount = Math.min(currentCount + 1, 4);
        await user.save();
        user.password = undefined;

        return res.status(200).json({
            success: true,
            profilePromptSkipCount: user.profilePromptSkipCount,
            mustCompleteProfile: user.profilePromptSkipCount >= 3,
            user,
        });
    } catch (error) {
        console.error("skipProfilePrompt:", error?.message || error);
        return res.status(500).json({
            success: false,
            message: "Could not update reminder count.",
        });
    }
};

const sendDeleteAccountOtp = async (req, res) => {
    try {
        const role = req.user?.role;
        if (role === "secretary" || role === "admin") {
            return res.status(403).json({
                success: false,
                message: "Secretary and admin accounts cannot be deleted from the app.",
            });
        }
        if (!["customer", "provider"].includes(role)) {
            return res.status(403).json({
                success: false,
                message: "This account cannot be deleted.",
            });
        }

        const user = await User.findById(req.user._id).select("phoneNumber role isActive");
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const phoneDigits = normalizePhoneDigits(user.phoneNumber);
        if (phoneDigits.length !== 10) {
            return res.status(400).json({
                success: false,
                message: "No valid mobile number is linked to this account.",
            });
        }

        await sendPhoneOtp(phoneDigits);

        return res.status(200).json({
            success: true,
            message: "OTP sent to your registered mobile number.",
            maskedPhone: `XXXXXX${phoneDigits.slice(-4)}`,
        });
    } catch (error) {
        console.error("Error in sendDeleteAccountOtp:", error?.message || error);
        return res.status(500).json({
            success: false,
            message: "Could not send verification OTP. Please try again.",
        });
    }
};

const deleteAccount = async (req, res) => {
    try {
        const role = req.user?.role;
        if (role === "secretary" || role === "admin") {
            return res.status(403).json({
                success: false,
                message: "Secretary and admin accounts cannot be deleted from the app.",
            });
        }
        if (!["customer", "provider"].includes(role)) {
            return res.status(403).json({
                success: false,
                message: "This account cannot be deleted.",
            });
        }

        const code = String(req.body?.code || "").trim();
        if (!code || code.length < 4) {
            return res.status(400).json({
                success: false,
                message: "Please enter the OTP sent to your registered mobile number.",
            });
        }

        const user = await User.findById(req.user._id);
        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const phoneDigits = normalizePhoneDigits(user.phoneNumber);
        if (phoneDigits.length !== 10) {
            return res.status(400).json({
                success: false,
                message: "No valid mobile number is linked to this account.",
            });
        }

        const approved = await verifyPhoneOtp(phoneDigits, code);
        if (!approved) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired OTP.",
            });
        }

        const reasonCategory = String(req.body?.reasonCategory || "").trim() || "No reason specified";
        const reasonDetail = String(req.body?.reasonDetail || "").trim().slice(0, 500);
        const rawPlatform = String(req.body?.platform || "").trim().toLowerCase();
        const platform = ["mobile", "web"].includes(rawPlatform) ? rawPlatform : "unknown";

        const place = String(
            user.city ||
            user.addressLine1 ||
            req.headers["x-vercel-ip-city"] ||
            ""
        ).trim();
        const region = String(
            user.state ||
            req.headers["x-vercel-ip-country-region"] ||
            req.headers["x-vercel-ip-country"] ||
            ""
        ).trim();

        await AccountDeletionReason.create({
            reasonCategory,
            reasonDetail,
            phoneNumber: phoneDigits,
            place,
            region,
            role: user.role === "provider" ? "provider" : "customer",
            communityName: user.communityCommunName || user.requestedCommunityName || "",
            platform,
        });

        await deleteCustomerOrProviderAccount(user);
        clearAuthCookies(res);

        return res.status(200).json({
            success: true,
            message: "Your account has been deleted.",
        });
    } catch (error) {
        console.error("Error in deleteAccount:", error.message);
        return res.status(500).json({
            success: false,
            message: "Could not delete account. Please try again.",
        });
    }
};

// Add service to wishlist
export const addServiceToWishlist = async (req, res) => {
  try {
    const { serviceId } = req.params;
    const userId = req.user._id;
    // Validate service exists
    const service = await ServiceOffering.findById(serviceId);
    if (!service) return res.status(404).json({success: false, message: 'Service not found'});
    // Add (no dupes)
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $addToSet: { wishlist: service._id } },
      { new: true }
    ).populate('wishlist');
    return res.status(200).json({ success: true, wishlist: updatedUser.wishlist });
  } catch(err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// Remove service from wishlist
export const removeServiceFromWishlist = async (req, res) => {
  try {
    const { serviceId } = req.params;
    const userId = req.user._id;
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $pull: { wishlist: serviceId } },
      { new: true }
    ).populate('wishlist');
    return res.status(200).json({ success: true, wishlist: updatedUser.wishlist });
  } catch(err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * @route GET /api/user/community-features
 * Returns broadcast/events visibility for the logged-in member's Commun community.
 */
const getCommunityFeatures = async (req, res) => {
    try {
        const communityHandle = req.user.communityCommunName
            ? String(req.user.communityCommunName).trim().toLowerCase()
            : "";

        if (!communityHandle) {
            return res.status(200).json({
                success: true,
                data: {
                    broadcast: false,
                    events: false,
                    communityCommunName: null,
                    hasCommunity: false,
                },
            });
        }

        const secretary = await User.findOne({
            role: "secretary",
            isActive: true,
            communName: communityHandle,
        })
            .select("featureToggles communName")
            .lean();

        if (!secretary) {
            return res.status(200).json({
                success: true,
                data: {
                    broadcast: false,
                    events: false,
                    communityCommunName: communityHandle,
                    hasCommunity: true,
                },
            });
        }

        const featureToggles = normalizeFeatureToggles(secretary.featureToggles);
        const eventToggles = normalizeEventToggles(secretary.eventToggles);
        const enabledEventTypes = getEnabledEventTypes(eventToggles);

        return res.status(200).json({
            success: true,
            data: {
                broadcast: Boolean(featureToggles.broadcast),
                events: Boolean(featureToggles.events),
                eventToggles,
                enabledEventTypes,
                communityCommunName: communityHandle,
                hasCommunity: true,
            },
        });
    } catch (error) {
        console.error("getCommunityFeatures:", error.message);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

/**
 * @route GET /api/user/community-broadcasts
 */
const listCommunityBroadcasts = async (req, res) => {
    try {
        const communityHandle = req.user.communityCommunName
            ? String(req.user.communityCommunName).trim().toLowerCase()
            : "";

        if (!communityHandle) {
            return res.status(200).json({
                success: true,
                data: { broadcasts: [], hasCommunity: false },
            });
        }

        const secretary = await User.findOne({
            role: "secretary",
            isActive: true,
            communName: communityHandle,
        })
            .select("featureToggles communName")
            .lean();

        const featureToggles = normalizeFeatureToggles(secretary?.featureToggles);
        if (!secretary || !featureToggles.broadcast) {
            return res.status(200).json({
                success: true,
                data: {
                    broadcasts: [],
                    communityCommunName: communityHandle,
                    hasCommunity: true,
                    broadcastEnabled: false,
                },
            });
        }

        const broadcasts = await Broadcast.find({ communityCommunName: communityHandle })
            .sort({ createdAt: -1 })
            .limit(100)
            .lean();

        return res.status(200).json({
            success: true,
            data: {
                broadcasts,
                communityCommunName: communityHandle,
                hasCommunity: true,
                broadcastEnabled: true,
            },
        });
    } catch (error) {
        console.error("listCommunityBroadcasts:", error.message);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

const getMemberCommunityHandle = (user) =>
    user.communityCommunName ? String(user.communityCommunName).trim().toLowerCase() : "";

const isCommunityEventsEnabled = async (communityHandle) => {
    if (!communityHandle) return false;
    const secretary = await User.findOne({
        role: "secretary",
        isActive: true,
        communName: communityHandle,
    })
        .select("featureToggles")
        .lean();
    return Boolean(normalizeFeatureToggles(secretary?.featureToggles).events);
};

/**
 * @route GET /api/user/community-events
 */
const listMemberCommunityEvents = async (req, res) => {
    try {
        const communityHandle = getMemberCommunityHandle(req.user);
        if (!communityHandle) {
            return res.status(200).json({
                success: true,
                data: { events: [], hasCommunity: false, eventsEnabled: false },
            });
        }

        const eventsEnabled = await isCommunityEventsEnabled(communityHandle);
        if (!eventsEnabled) {
            return res.status(200).json({
                success: true,
                data: {
                    events: [],
                    communityCommunName: communityHandle,
                    hasCommunity: true,
                    eventsEnabled: false,
                    enabledEventTypes: [],
                },
            });
        }

        const eventToggles = await getCommunityEventToggles(communityHandle);
        const enabledEventTypes = getEnabledEventTypes(eventToggles);

        const eventsRaw = await CommunityEvent.find({
            communityCommunName: communityHandle,
            expiresAt: { $gte: new Date() },
        })
            .populate("author", "firstName lastName role email phoneNumber")
            .sort({ expiresAt: 1, createdAt: -1 })
            .limit(100)
            .lean();

        const events = eventsRaw.filter((event) =>
            isEventTypeEnabled(eventToggles, event.eventType || DEFAULT_EVENT_TYPE)
        );

        return res.status(200).json({
            success: true,
            data: {
                events,
                communityCommunName: communityHandle,
                hasCommunity: true,
                eventsEnabled: true,
                enabledEventTypes,
            },
        });
    } catch (error) {
        console.error("listMemberCommunityEvents:", error.message);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

/**
 * @route POST /api/user/community-events
 */
const createMemberCommunityEvent = async (req, res) => {
    try {
        if (!["customer", "provider"].includes(req.user.role)) {
            return res.status(403).json({ success: false, message: "Only community members can create events here." });
        }

        const communityHandle = getMemberCommunityHandle(req.user);
        if (!communityHandle) {
            return res.status(400).json({
                success: false,
                message: "Join a Commun community before creating events.",
            });
        }

        const eventsEnabled = await isCommunityEventsEnabled(communityHandle);
        if (!eventsEnabled) {
            return res.status(403).json({
                success: false,
                message: "Events are not enabled for your community.",
            });
        }

        const title = String(req.body?.title || "").trim();
        const description = String(req.body?.description || "").trim();
        const expiryCheck = validateEventExpiry(req.body?.expiresAt);
        const typeCheck = parseEventType(req.body?.eventType, { required: true });

        if (!title) {
            return res.status(400).json({ success: false, message: "Title is required." });
        }
        if (!description) {
            return res.status(400).json({ success: false, message: "Description is required." });
        }
        if (!expiryCheck.ok) {
            return res.status(400).json({ success: false, message: expiryCheck.message });
        }
        if (!typeCheck.ok) {
            return res.status(400).json({ success: false, message: typeCheck.message });
        }

        const eventToggles = await getCommunityEventToggles(communityHandle);
        if (!isEventTypeEnabled(eventToggles, typeCheck.eventType)) {
            return res.status(403).json({
                success: false,
                message: "This event type is not enabled for your community.",
            });
        }
        if (title.length > 120) {
            return res.status(400).json({ success: false, message: "Title must be 120 characters or less." });
        }
        if (description.length > 2000) {
            return res.status(400).json({ success: false, message: "Description must be 2000 characters or less." });
        }

        const attachmentResult = await buildAttachmentsFromRequest(req);
        if (!attachmentResult.ok) {
            return res.status(400).json({ success: false, message: attachmentResult.message });
        }

        const event = await CommunityEvent.create({
            communityCommunName: communityHandle,
            author: req.user._id,
            title,
            description,
            eventType: typeCheck.eventType,
            expiresAt: expiryCheck.expiresAt,
            attachments: attachmentResult.attachments,
        });

        const populated = await CommunityEvent.findById(event._id)
            .populate("author", "firstName lastName role email phoneNumber")
            .lean();

        try {
            await notifyCommunityMembers({
                communityCommunName: communityHandle,
                excludeUserId: req.user._id,
                title: "New community event",
                body: title,
                url: "/community/events",
                tag: `event-${String(event._id)}`,
                inboxCategory: "events",
                inboxTitle: title,
                inboxMessage: description,
                inboxDestination: "/community/events",
            });
        } catch (pushError) {
            console.error("createMemberCommunityEvent push failed:", pushError?.message || pushError);
        }

        return res.status(201).json({
            success: true,
            message: "Event created.",
            data: { event: populated },
        });
    } catch (error) {
        console.error("createMemberCommunityEvent:", error.message);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

/**
 * @route DELETE /api/user/community-events/:eventId
 */
const deleteMemberCommunityEvent = async (req, res) => {
    try {
        const communityHandle = getMemberCommunityHandle(req.user);
        if (!communityHandle) {
            return res.status(400).json({ success: false, message: "No Commun community on this account." });
        }

        const { eventId } = req.params;
        const event = await CommunityEvent.findOne({
            _id: eventId,
            communityCommunName: communityHandle,
            author: req.user._id,
        });

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found or you can only delete your own events.",
            });
        }

        await deleteEventAttachments(event.attachments);
        await event.deleteOne();

        return res.status(200).json({
            success: true,
            message: "Event deleted.",
            data: { eventId },
        });
    } catch (error) {
        console.error("deleteMemberCommunityEvent:", error.message);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

// --- Single Export Block ---
export {
    listSignupCommunities,
    sendSignupOtp,
    verifySignupOtp,
    sendLoginOtp,
    verifyLoginOtp,
    register,
    completeProfile,
    skipProfilePrompt,
    login,
    logout,
    checkAuth,
    getCommunityFeatures,
    listCommunityBroadcasts,
    listMemberCommunityEvents,
    createMemberCommunityEvent,
    deleteMemberCommunityEvent,
    listCommunityDirectory,
    joinCommunity,
    updateUserProfile,
    changePassword,
    sendDeleteAccountOtp,
    deleteAccount,
    forgotPassword,
    resetPassword
};