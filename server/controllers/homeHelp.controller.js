import HomeHelpCategory from "../models/homeHelpCategory.model.js";
import HomeHelpReview from "../models/homeHelpReview.model.js";
import HomeHelp from "../models/homeHelp.model.js";
import {
  S3_FOLDERS,
  uploadBufferToS3,
  deleteS3AssetByUrl,
} from "../utils/s3Upload.js";
import { sanitizeBusinessDescriptionHtml } from "../utils/sanitizeHtml.js";
import { recordAnalyticsEvent } from "../utils/analyticsRecorder.js";

const normalizeOptional = (value) => String(value ?? "").trim();

const parseStringArray = (value) => {
  if (Array.isArray(value)) return value.map(normalizeOptional).filter(Boolean);
  if (typeof value !== "string" || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.map(normalizeOptional).filter(Boolean);
  } catch {
    // Fall through to comma-separated values.
  }
  return value.split(",").map(normalizeOptional).filter(Boolean);
};

const parseDate = (value) => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const getCommunityHandle = (req) => {
  const secretary = req.user;
  return secretary?.communName ? String(secretary.communName).trim().toLowerCase() : "";
};

const getMemberCommunityHandle = (user) => {
  if (!user) return "";
  if (user.role === "secretary") {
    return user.communName ? String(user.communName).trim().toLowerCase() : "";
  }
  return user.communityCommunName
    ? String(user.communityCommunName).trim().toLowerCase()
    : user.communName
      ? String(user.communName).trim().toLowerCase()
      : "";
};

const publicProfile = (profile) => {
  const plain = typeof profile.toObject === "function" ? profile.toObject() : { ...profile };
  return {
    _id: plain._id,
    communityCommunName: plain.communityCommunName,
    name: plain.name,
    profileImageUrl: plain.profileImageUrl,
    category: plain.category,
    description: plain.description,
    experienceYears: plain.experienceYears,
    languages: plain.languages,
    addressOrArea: plain.addressOrArea,
    status: plain.status,
    availabilityStatus: plain.availabilityStatus,
    availabilityMonth: plain.availabilityMonth,
    availabilityFrom: plain.availabilityFrom,
    availabilityUntil: plain.availabilityUntil,
    policeVerificationStatus: plain.policeVerificationStatus,
    averageRating: plain.averageRating,
    totalReviews: plain.totalReviews,
    profileViews: plain.profileViews,
    contactClicks: plain.contactClicks,
    callClicks: plain.callClicks,
    emailClicks: plain.emailClicks,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
};

export const listHomeHelpCategoriesAdmin = async (req, res) => {
  try {
    const search = normalizeOptional(req.query.search).slice(0, 80);
    const query = search ? { name: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } } : {};
    const categories = await HomeHelpCategory.find(query).sort({ sortOrder: 1, name: 1 }).lean();
    return res.status(200).json({ success: true, data: { categories } });
  } catch (error) {
    console.error("listHomeHelpCategoriesAdmin:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const createHomeHelpCategoryAdmin = async (req, res) => {
  try {
    const name = normalizeOptional(req.body?.name);
    if (!name) return res.status(400).json({ success: false, message: "Category name is required." });
    const category = await HomeHelpCategory.create({
      name,
      description: normalizeOptional(req.body?.description).slice(0, 500),
      icon: normalizeOptional(req.body?.icon).slice(0, 80) || "Home",
      sortOrder: Number.isFinite(Number(req.body?.sortOrder)) ? Number(req.body.sortOrder) : 0,
      isActive: req.body?.isActive !== false,
    });
    return res.status(201).json({ success: true, message: "Home Help category created.", data: { category } });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(400).json({ success: false, message: "A category with this name already exists." });
    }
    console.error("createHomeHelpCategoryAdmin:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const updateHomeHelpCategoryAdmin = async (req, res) => {
  try {
    const category = await HomeHelpCategory.findById(req.params.categoryId);
    if (!category) return res.status(404).json({ success: false, message: "Category not found." });
    const oldName = category.name;
    if (req.body?.name !== undefined) category.name = normalizeOptional(req.body.name);
    if (req.body?.description !== undefined) category.description = normalizeOptional(req.body.description).slice(0, 500);
    if (req.body?.icon !== undefined) category.icon = normalizeOptional(req.body.icon).slice(0, 80) || "Home";
    if (req.body?.sortOrder !== undefined) category.sortOrder = Number(req.body.sortOrder) || 0;
    if (req.body?.isActive !== undefined) category.isActive = req.body.isActive === true || req.body.isActive === "true";
    await category.save();
    if (category.name !== oldName) {
      await HomeHelp.updateMany(
        { category: oldName },
        { $set: { category: category.name, updatedBy: req.user._id } }
      );
    }
    return res.status(200).json({ success: true, message: "Category updated.", data: { category } });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(400).json({ success: false, message: "A category with this name already exists." });
    }
    console.error("updateHomeHelpCategoryAdmin:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const listHomeHelpProfilesByCategoryAdmin = async (req, res) => {
  try {
    const category = await HomeHelpCategory.findById(req.params.categoryId).lean();
    if (!category) return res.status(404).json({ success: false, message: "Category not found." });
    const profiles = await HomeHelp.find({ category: category.name })
      .sort({ communityCommunName: 1, name: 1 })
      .lean();
    return res.status(200).json({
      success: true,
      data: {
        category,
        profiles,
        counts: {
          total: profiles.length,
          active: profiles.filter((profile) => profile.status === "active").length,
          inactive: profiles.filter((profile) => profile.status === "inactive").length,
          pending: profiles.filter((profile) => profile.status === "pending").length,
          available: profiles.filter((profile) => profile.availabilityStatus === "available").length,
          policeVerified: profiles.filter((profile) => profile.policeVerificationStatus === "verified").length,
        },
      },
    });
  } catch (error) {
    console.error("listHomeHelpProfilesByCategoryAdmin:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const updateHomeHelpProfileAdmin = async (req, res) => {
  try {
    const profile = await HomeHelp.findById(req.params.profileId);
    if (!profile) return res.status(404).json({ success: false, message: "Home Help profile not found." });

    if (req.body?.status !== undefined) {
      const status = normalizeOptional(req.body.status).toLowerCase();
      if (!["active", "inactive", "pending", "rejected"].includes(status)) {
        return res.status(400).json({ success: false, message: "Invalid profile status." });
      }
      profile.status = status;
    }
    if (req.body?.availabilityStatus !== undefined) {
      const availabilityStatus = normalizeOptional(req.body.availabilityStatus).toLowerCase();
      if (!["available", "not_available", "pending_confirmation", "expired"].includes(availabilityStatus)) {
        return res.status(400).json({ success: false, message: "Invalid availability status." });
      }
      profile.availabilityStatus = availabilityStatus;
      profile.availabilityLastUpdatedAt = new Date();
      profile.availabilityMarkedBy = req.user._id;
    }
    if (req.body?.policeVerificationStatus !== undefined) {
      const policeVerificationStatus = normalizeOptional(req.body.policeVerificationStatus).toLowerCase();
      if (!["pending", "submitted", "verified", "rejected"].includes(policeVerificationStatus)) {
        return res.status(400).json({ success: false, message: "Invalid police verification status." });
      }
      profile.policeVerificationStatus = policeVerificationStatus;
      if (policeVerificationStatus === "verified") {
        profile.policeVerifiedAt = new Date();
        profile.policeVerifiedBy = req.user._id;
      } else if (policeVerificationStatus === "pending" || policeVerificationStatus === "rejected") {
        profile.policeVerifiedAt = null;
        profile.policeVerifiedBy = null;
      }
    }
    const policeDocumentFile = req.files?.policeVerificationDocument?.[0];
    if (policeDocumentFile) {
      if (profile.policeVerificationDocument?.url) {
        await deleteS3AssetByUrl(profile.policeVerificationDocument.url);
      }
      const uploaded = await uploadBufferToS3(
        policeDocumentFile,
        S3_FOLDERS.HOME_HELP_DOCUMENT
      );
      profile.policeVerificationDocument = {
        name: policeDocumentFile.originalname || "Police Verification Document",
        url: uploaded.url,
        publicId: uploaded.public_id,
        mimeType: policeDocumentFile.mimetype || "application/octet-stream",
        size: policeDocumentFile.size || 0,
      };
      if (!req.body?.policeVerificationStatus) {
        profile.policeVerificationStatus = "submitted";
      }
    }
    profile.updatedBy = req.user._id;
    await profile.save();
    return res.status(200).json({
      success: true,
      message: "Home Help profile updated.",
      data: { profile },
    });
  } catch (error) {
    console.error("updateHomeHelpProfileAdmin:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const listHomeHelpCategories = async (req, res) => {
  try {
    const categories = await HomeHelpCategory.find({ isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .lean();
    return res.status(200).json({ success: true, data: { categories } });
  } catch (error) {
    console.error("listHomeHelpCategories:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const listHomeHelpForSecretary = async (req, res) => {
  try {
    const communityHandle = getCommunityHandle(req);
    if (!communityHandle) {
      return res.status(200).json({
        success: true,
        data: { profiles: [], categories: [], needsCommunName: true, communityCommunName: null },
      });
    }

    const [profiles, categories] = await Promise.all([
      HomeHelp.find({ communityCommunName: communityHandle }).sort({ createdAt: -1 }).lean(),
      HomeHelpCategory.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
    ]);
    return res.status(200).json({
      success: true,
      data: { profiles, categories, needsCommunName: false, communityCommunName: communityHandle },
    });
  } catch (error) {
    console.error("listHomeHelpForSecretary:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

const validateAndPrepare = async (req, { existing = null } = {}) => {
  const category = req.body?.category !== undefined
    ? normalizeOptional(req.body.category)
    : existing?.category || "";
  const name = req.body?.name !== undefined
    ? normalizeOptional(req.body.name)
    : existing?.name || "";
  const phone = req.body?.phone !== undefined
    ? normalizeOptional(req.body.phone)
    : existing?.phone || "";
  const email = req.body?.email !== undefined
    ? normalizeOptional(req.body.email).toLowerCase()
    : existing?.email || "";

  if (!category) throw Object.assign(new Error("Category is required."), { status: 400 });
  if (!name) throw Object.assign(new Error("Name is required."), { status: 400 });
  if (!phone) throw Object.assign(new Error("Phone number is required."), { status: 400 });

  const validCategory = await HomeHelpCategory.findOne({ name: category, isActive: true }).lean();
  if (!validCategory) throw Object.assign(new Error("Invalid or inactive Home Help category."), { status: 400 });

  const status = req.body?.status !== undefined
    ? normalizeOptional(req.body.status).toLowerCase()
    : existing?.status || "active";
  if (!["active", "inactive", "pending", "rejected"].includes(status)) {
    throw Object.assign(new Error("Invalid profile status."), { status: 400 });
  }

  const availabilityStatus = req.body?.availabilityStatus !== undefined
    ? normalizeOptional(req.body.availabilityStatus).toLowerCase()
    : existing?.availabilityStatus || "pending_confirmation";
  if (!["available", "not_available", "pending_confirmation", "expired"].includes(availabilityStatus)) {
    throw Object.assign(new Error("Invalid availability status."), { status: 400 });
  }

  const policeVerificationStatus = req.body?.policeVerificationStatus !== undefined
    ? normalizeOptional(req.body.policeVerificationStatus).toLowerCase()
    : existing?.policeVerificationStatus || "pending";
  if (!["pending", "submitted", "verified", "rejected"].includes(policeVerificationStatus)) {
    throw Object.assign(new Error("Invalid police verification status."), { status: 400 });
  }

  const experienceRaw = req.body?.experienceYears !== undefined
    ? req.body.experienceYears
    : existing?.experienceYears ?? 0;
  const experienceYears = Number(experienceRaw);
  if (!Number.isFinite(experienceYears) || experienceYears < 0 || experienceYears > 100) {
    throw Object.assign(new Error("Experience years must be between 0 and 100."), { status: 400 });
  }

  return {
    category,
    name,
    phone,
    email,
    description: req.body?.description !== undefined
      ? sanitizeBusinessDescriptionHtml(req.body.description)
      : existing?.description || "",
    experienceYears,
    languages: req.body?.languages !== undefined
      ? parseStringArray(req.body.languages)
      : existing?.languages || [],
    addressOrArea: req.body?.addressOrArea !== undefined
      ? normalizeOptional(req.body.addressOrArea).slice(0, 500)
      : existing?.addressOrArea || "",
    status,
    availabilityStatus,
    availabilityMonth: req.body?.availabilityMonth !== undefined
      ? normalizeOptional(req.body.availabilityMonth).slice(0, 7)
      : existing?.availabilityMonth || "",
    availabilityFrom: req.body?.availabilityFrom !== undefined
      ? parseDate(req.body.availabilityFrom)
      : existing?.availabilityFrom || null,
    availabilityUntil: req.body?.availabilityUntil !== undefined
      ? parseDate(req.body.availabilityUntil)
      : existing?.availabilityUntil || null,
    policeVerificationStatus,
  };
};

export const createHomeHelpForSecretary = async (req, res) => {
  try {
    const communityHandle = getCommunityHandle(req);
    if (!communityHandle) return res.status(400).json({ success: false, message: "Set your Commun name first." });

    const data = await validateAndPrepare(req);
    const profileImageFile = req.files?.profileImage?.[0];
    if (profileImageFile && !profileImageFile.mimetype?.startsWith("image/")) {
      return res.status(400).json({ success: false, message: "Profile photo must be an image." });
    }

    let profileImageUrl = "";
    let profileImagePublicId = "";
    if (profileImageFile) {
      const uploaded = await uploadBufferToS3(profileImageFile, S3_FOLDERS.HOME_HELP_PROFILE);
      profileImageUrl = uploaded.url;
      profileImagePublicId = uploaded.public_id;
    }

    const documents = [];
    for (const file of req.files?.documents || []) {
      const uploaded = await uploadBufferToS3(file, S3_FOLDERS.HOME_HELP_DOCUMENT);
      documents.push({
        name: file.originalname || "Document",
        url: uploaded.url,
        publicId: uploaded.public_id,
        mimeType: file.mimetype || "application/octet-stream",
        size: file.size || 0,
      });
    }

    let policeVerificationDocument = {};
    const policeDocumentFile = req.files?.policeVerificationDocument?.[0];
    if (policeDocumentFile) {
      const uploaded = await uploadBufferToS3(
        policeDocumentFile,
        S3_FOLDERS.HOME_HELP_DOCUMENT
      );
      policeVerificationDocument = {
        name: policeDocumentFile.originalname || "Police Verification Document",
        url: uploaded.url,
        publicId: uploaded.public_id,
        mimeType: policeDocumentFile.mimetype || "application/octet-stream",
        size: policeDocumentFile.size || 0,
      };
    }

    const profile = await HomeHelp.create({
      ...data,
      communityCommunName: communityHandle,
      profileImageUrl,
      profileImagePublicId,
      documents,
      policeVerificationDocument,
      availabilityLastUpdatedAt: new Date(),
      availabilityMarkedBy: req.user._id,
      createdBy: req.user._id,
      updatedBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Home Help profile created.",
      data: { profile },
    });
  } catch (error) {
    if (error?.status) return res.status(error.status).json({ success: false, message: error.message });
    console.error("createHomeHelpForSecretary:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const updateHomeHelpForSecretary = async (req, res) => {
  try {
    const communityHandle = getCommunityHandle(req);
    if (!communityHandle) return res.status(400).json({ success: false, message: "Set your Commun name first." });

    const profile = await HomeHelp.findOne({
      _id: req.params.profileId,
      communityCommunName: communityHandle,
    });
    if (!profile) return res.status(404).json({ success: false, message: "Home Help profile not found." });

    const data = await validateAndPrepare(req, { existing: profile });

    const profileImageFile = req.files?.profileImage?.[0];
    if (profileImageFile && !profileImageFile.mimetype?.startsWith("image/")) {
      return res.status(400).json({ success: false, message: "Profile photo must be an image." });
    }
    if (profileImageFile) {
      if (profile.profileImageUrl) await deleteS3AssetByUrl(profile.profileImageUrl);
      const uploaded = await uploadBufferToS3(profileImageFile, S3_FOLDERS.HOME_HELP_PROFILE);
      profile.profileImageUrl = uploaded.url;
      profile.profileImagePublicId = uploaded.public_id;
    } else if (req.body?.removeProfileImage === "true" || req.body?.removeProfileImage === true) {
      if (profile.profileImageUrl) await deleteS3AssetByUrl(profile.profileImageUrl);
      profile.profileImageUrl = "";
      profile.profileImagePublicId = "";
    }

    let removeDocumentIds = [];
    if (req.body?.removeDocumentIds) {
      try {
        removeDocumentIds = typeof req.body.removeDocumentIds === "string"
          ? JSON.parse(req.body.removeDocumentIds)
          : req.body.removeDocumentIds;
      } catch {
        removeDocumentIds = [];
      }
    }
    if (Array.isArray(removeDocumentIds) && removeDocumentIds.length) {
      const removeSet = new Set(removeDocumentIds.map(String));
      const kept = [];
      for (const document of profile.documents || []) {
        if (removeSet.has(String(document.publicId)) || removeSet.has(String(document._id))) {
          await deleteS3AssetByUrl(document.url);
        } else {
          kept.push(document);
        }
      }
      profile.documents = kept;
    }

    for (const file of req.files?.documents || []) {
      const uploaded = await uploadBufferToS3(file, S3_FOLDERS.HOME_HELP_DOCUMENT);
      profile.documents.push({
        name: file.originalname || "Document",
        url: uploaded.url,
        publicId: uploaded.public_id,
        mimeType: file.mimetype || "application/octet-stream",
        size: file.size || 0,
      });
    }

    const policeDocumentFile = req.files?.policeVerificationDocument?.[0];
    if (policeDocumentFile) {
      if (profile.policeVerificationDocument?.url) {
        await deleteS3AssetByUrl(profile.policeVerificationDocument.url);
      }
      const uploaded = await uploadBufferToS3(
        policeDocumentFile,
        S3_FOLDERS.HOME_HELP_DOCUMENT
      );
      profile.policeVerificationDocument = {
        name: policeDocumentFile.originalname || "Police Verification Document",
        url: uploaded.url,
        publicId: uploaded.public_id,
        mimeType: policeDocumentFile.mimetype || "application/octet-stream",
        size: policeDocumentFile.size || 0,
      };
      if (profile.policeVerificationStatus === "pending") {
        profile.policeVerificationStatus = "submitted";
      }
    }

    Object.assign(profile, data);
    profile.availabilityLastUpdatedAt = new Date();
    profile.availabilityMarkedBy = req.user._id;
    profile.updatedBy = req.user._id;
    await profile.save();

    return res.status(200).json({
      success: true,
      message: "Home Help profile updated.",
      data: { profile },
    });
  } catch (error) {
    if (error?.status) return res.status(error.status).json({ success: false, message: error.message });
    console.error("updateHomeHelpForSecretary:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const deleteHomeHelpForSecretary = async (req, res) => {
  try {
    const communityHandle = getCommunityHandle(req);
    const profile = await HomeHelp.findOne({
      _id: req.params.profileId,
      communityCommunName: communityHandle,
    });
    if (!profile) return res.status(404).json({ success: false, message: "Home Help profile not found." });

    if (profile.profileImageUrl) await deleteS3AssetByUrl(profile.profileImageUrl);
    for (const document of profile.documents || []) {
      await deleteS3AssetByUrl(document.url);
    }
    if (profile.policeVerificationDocument?.url) {
      await deleteS3AssetByUrl(profile.policeVerificationDocument.url);
    }
    await profile.deleteOne();
    return res.status(200).json({
      success: true,
      message: "Home Help profile deleted.",
      data: { profileId: req.params.profileId },
    });
  } catch (error) {
    console.error("deleteHomeHelpForSecretary:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const listCommunityHomeHelp = async (req, res) => {
  try {
    const communityHandle = getMemberCommunityHandle(req.user);
    if (!communityHandle) {
      return res.status(200).json({
        success: true,
        data: { profiles: [], categories: [], needsCommunity: true, communityCommunName: null },
      });
    }

    const category = normalizeOptional(req.query.category);
    const search = normalizeOptional(req.query.search).slice(0, 80);
    const query = {
      communityCommunName: communityHandle,
      status: "active",
    };
    if (category) query.category = category;
    if (search) {
      const safe = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { name: { $regex: safe, $options: "i" } },
        { description: { $regex: safe, $options: "i" } },
        { addressOrArea: { $regex: safe, $options: "i" } },
      ];
    }

    const [profiles, categories] = await Promise.all([
      HomeHelp.find(query).sort({ availabilityStatus: 1, createdAt: -1 }).lean(),
      HomeHelpCategory.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        profiles: profiles.map(publicProfile),
        categories,
        needsCommunity: false,
        communityCommunName: communityHandle,
      },
    });
  } catch (error) {
    console.error("listCommunityHomeHelp:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const getCommunityHomeHelpProfile = async (req, res) => {
  try {
    const communityHandle = getMemberCommunityHandle(req.user);
    if (!communityHandle) return res.status(400).json({ success: false, message: "Join a community first." });
    const profile = await HomeHelp.findOne({
      _id: req.params.profileId,
      communityCommunName: communityHandle,
      status: "active",
    }).lean();
    if (!profile) return res.status(404).json({ success: false, message: "Home Help profile not found." });

    await recordAnalyticsEvent({
      eventType: "profile_view",
      platform: "web",
      userId: req.user?._id || null,
      entityType: "home_help",
      entityId: profile._id,
      communityCommunName: communityHandle,
      route: req.originalUrl || `/community/home-help/${profile._id}`,
      source: "home_help",
    });
    await HomeHelp.updateOne({ _id: profile._id }, { $inc: { profileViews: 1 } });

    return res.status(200).json({
      success: true,
      data: { profile: publicProfile(profile) },
    });
  } catch (error) {
    console.error("getCommunityHomeHelpProfile:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const contactHomeHelpProfile = async (req, res) => {
  try {
    const communityHandle = getMemberCommunityHandle(req.user);
    const action = normalizeOptional(req.body?.action).toLowerCase();
    if (!["call", "email"].includes(action)) {
      return res.status(400).json({ success: false, message: "Invalid contact action." });
    }
    const profile = await HomeHelp.findOne({
      _id: req.params.profileId,
      communityCommunName: communityHandle,
      status: "active",
    }).lean();
    if (!profile) return res.status(404).json({ success: false, message: "Home Help profile not found." });

    const update = action === "call"
      ? { $inc: { contactClicks: 1, callClicks: 1 } }
      : { $inc: { contactClicks: 1, emailClicks: 1 } };
    await HomeHelp.updateOne({ _id: profile._id }, update);
    await recordAnalyticsEvent({
      eventType: "contact_click",
      platform: "web",
      userId: req.user?._id || null,
      entityType: "home_help",
      entityId: profile._id,
      communityCommunName: communityHandle,
      route: req.originalUrl || `/community/home-help/${profile._id}`,
      source: action,
    });

    return res.status(200).json({
      success: true,
      data: action === "call"
        ? { action: "call", phone: profile.phone }
        : { action: "email", email: profile.email },
    });
  } catch (error) {
    console.error("contactHomeHelpProfile:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

const syncHomeHelpRatingStats = async (homeHelpId) => {
  const [stats] = await HomeHelpReview.aggregate([
    { $match: { homeHelp: homeHelpId } },
    {
      $group: {
        _id: "$homeHelp",
        totalReviews: { $sum: 1 },
        ratedSum: {
          $sum: {
            $cond: [{ $gte: [{ $ifNull: ["$rating", 0] }, 1] }, "$rating", 0],
          },
        },
        ratedCount: {
          $sum: {
            $cond: [{ $gte: [{ $ifNull: ["$rating", 0] }, 1] }, 1, 0],
          },
        },
      },
    },
  ]);

  const totalReviews = stats?.totalReviews || 0;
  const averageRating =
    stats?.ratedCount > 0
      ? Number((stats.ratedSum / stats.ratedCount).toFixed(1))
      : 0;

  await HomeHelp.updateOne(
    { _id: homeHelpId },
    { $set: { averageRating, totalReviews } }
  );

  return { averageRating, totalReviews };
};

export const listHomeHelpReviews = async (req, res) => {
  try {
    const communityHandle = getMemberCommunityHandle(req.user);
    if (!communityHandle) {
      return res.status(400).json({ success: false, message: "Join a community first." });
    }

    const profile = await HomeHelp.findOne({
      _id: req.params.profileId,
      communityCommunName: communityHandle,
      status: "active",
    })
      .select("_id averageRating totalReviews")
      .lean();

    if (!profile) {
      return res.status(404).json({ success: false, message: "Home Help profile not found." });
    }

    const reviews = await HomeHelpReview.find({ homeHelp: profile._id })
      .sort({ createdAt: -1 })
      .populate("user", "firstName lastName profileImage flatNumber")
      .lean();

    return res.status(200).json({
      success: true,
      data: {
        reviews,
        averageRating: profile.averageRating || 0,
        totalReviews: profile.totalReviews || 0,
      },
    });
  } catch (error) {
    console.error("listHomeHelpReviews:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const upsertHomeHelpReview = async (req, res) => {
  try {
    const communityHandle = getMemberCommunityHandle(req.user);
    if (!communityHandle) {
      return res.status(400).json({ success: false, message: "Join a community first." });
    }

    const profile = await HomeHelp.findOne({
      _id: req.params.profileId,
      communityCommunName: communityHandle,
      status: "active",
    })
      .select("_id communityCommunName")
      .lean();

    if (!profile) {
      return res.status(404).json({ success: false, message: "Home Help profile not found." });
    }

    const rawRating = req.body?.rating;
    const rating =
      rawRating === null || rawRating === undefined || rawRating === ""
        ? null
        : Number(rawRating);
    if (rating !== null && (!Number.isFinite(rating) || rating < 1 || rating > 5)) {
      return res.status(400).json({ success: false, message: "Rating must be between 1 and 5." });
    }

    const comment = normalizeOptional(req.body?.comment).slice(0, 1500);
    if (!comment && rating === null) {
      return res.status(400).json({ success: false, message: "Please provide a rating or review." });
    }

    const review = await HomeHelpReview.findOneAndUpdate(
      { homeHelp: profile._id, user: req.user._id },
      {
        $set: {
          communityCommunName: communityHandle,
          rating: rating !== null ? Math.round(rating) : null,
          comment,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).populate("user", "firstName lastName profileImage flatNumber");

    const stats = await syncHomeHelpRatingStats(profile._id);

    return res.status(200).json({
      success: true,
      message: "Review saved.",
      data: {
        review,
        averageRating: stats.averageRating,
        totalReviews: stats.totalReviews,
      },
    });
  } catch (error) {
    console.error("upsertHomeHelpReview:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const deleteHomeHelpReview = async (req, res) => {
  try {
    const communityHandle = getMemberCommunityHandle(req.user);
    if (!communityHandle) {
      return res.status(400).json({ success: false, message: "Join a community first." });
    }

    const review = await HomeHelpReview.findOne({
      _id: req.params.reviewId,
      homeHelp: req.params.profileId,
    });

    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found." });
    }

    const isOwner = String(review.user) === String(req.user._id);
    const isMod = ["admin", "secretary"].includes(req.user.role) &&
      review.communityCommunName === communityHandle;

    if (!isOwner && !isMod) {
      return res.status(403).json({ success: false, message: "Not allowed to delete this review." });
    }

    await HomeHelpReview.deleteOne({ _id: review._id });
    const stats = await syncHomeHelpRatingStats(review.homeHelp);

    return res.status(200).json({
      success: true,
      message: "Review deleted.",
      data: {
        averageRating: stats.averageRating,
        totalReviews: stats.totalReviews,
      },
    });
  } catch (error) {
    console.error("deleteHomeHelpReview:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
