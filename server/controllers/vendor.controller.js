import Vendor from "../models/vendor.model.js";
import VendorReview from "../models/vendorReview.model.js";
import { S3_FOLDERS, uploadBufferToS3, deleteS3AssetByUrl } from "../utils/s3Upload.js";
import { sanitizeBusinessDescriptionHtml } from "../utils/sanitizeHtml.js";

const normalizeCategory = (value) =>
  String(value || "")
    .trim()
    .replace(/\s+/g, " ");

const normalizeOptional = (value) => String(value || "").trim();
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Members see vendors only for the community they joined (`communityCommunName`). */
const getVendorCommunityHandle = (user) => {
  if (!user) return "";
  if (user.role === "secretary") {
    return user.communName ? String(user.communName).trim().toLowerCase() : "";
  }
  return user.communityCommunName ? String(user.communityCommunName).trim().toLowerCase() : "";
};

/**
 * Secretary: list categories based on already-created vendors
 * GET /api/secretary/vendors/categories
 */
const listVendorCategoriesForSecretary = async (req, res) => {
  try {
    const communityHandle = req.user?.communName ? String(req.user.communName).trim().toLowerCase() : "";
    if (!communityHandle) {
      return res.status(200).json({
        success: true,
        data: { categories: [], needsCommunName: true, communityCommunName: null },
      });
    }

    const categories = await Vendor.distinct("category", { communityCommunName: communityHandle });
    categories.sort((a, b) => String(a).localeCompare(String(b)));

    return res.status(200).json({
      success: true,
      data: { categories, needsCommunName: false, communityCommunName: communityHandle },
    });
  } catch (error) {
    console.error("listVendorCategoriesForSecretary:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

/**
 * Secretary: list vendors (optionally filter by category)
 * GET /api/secretary/vendors?category=
 */
const listVendorsForSecretary = async (req, res) => {
  try {
    const communityHandle = req.user?.communName ? String(req.user.communName).trim().toLowerCase() : "";
    if (!communityHandle) {
      return res.status(200).json({
        success: true,
        data: { vendors: [], needsCommunName: true, communityCommunName: null },
      });
    }

    const category = normalizeCategory(req.query?.category);
    const query = { communityCommunName: communityHandle };
    if (category) query.category = category;

    const vendors = await Vendor.find(query).sort({ createdAt: -1 }).lean();
    return res.status(200).json({
      success: true,
      data: { vendors, needsCommunName: false, communityCommunName: communityHandle },
    });
  } catch (error) {
    console.error("listVendorsForSecretary:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

/**
 * Secretary: create vendor
 * POST /api/secretary/vendors
 */
const createVendorForSecretary = async (req, res) => {
  try {
    const communityHandle = req.user?.communName ? String(req.user.communName).trim().toLowerCase() : "";
    if (!communityHandle) {
      return res.status(400).json({ success: false, message: "Set your Commun name first." });
    }

    const category = normalizeCategory(req.body?.category);
    const name = normalizeOptional(req.body?.name);
    const phone = normalizeOptional(req.body?.phone);
    const email = normalizeOptional(req.body?.email).toLowerCase();
    const service = normalizeOptional(req.body?.service);
    const description = sanitizeBusinessDescriptionHtml(req.body?.description || "");

    if (!category) return res.status(400).json({ success: false, message: "Category is required." });
    if (!name) return res.status(400).json({ success: false, message: "Vendor name is required." });
    if (!phone && !email) {
      return res.status(400).json({ success: false, message: "Phone or email is required." });
    }

    const profileImageFile = req.files?.profileImage?.[0];
    if (profileImageFile && !profileImageFile.mimetype?.startsWith("image/")) {
      return res.status(400).json({ success: false, message: "Profile photo must be an image." });
    }

    let profileImageUrl = "";
    let profileImagePublicId = "";
    if (profileImageFile) {
      const uploaded = await uploadBufferToS3(profileImageFile, S3_FOLDERS.VENDOR_PROFILE);
      profileImageUrl = uploaded.url;
      profileImagePublicId = uploaded.public_id;
    }

    const documents = [];
    for (const file of req.files?.documents || []) {
      const uploaded = await uploadBufferToS3(file, S3_FOLDERS.VENDOR_DOCUMENT);
      documents.push({
        name: file.originalname || "Document",
        url: uploaded.url,
        publicId: uploaded.public_id,
        mimeType: file.mimetype || "application/octet-stream",
        size: file.size || 0,
      });
    }

    const vendor = await Vendor.create({
      communityCommunName: communityHandle,
      category,
      name,
      phone,
      email,
      service,
      description,
      profileImageUrl,
      profileImagePublicId,
      documents,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Vendor created.",
      data: { vendor },
    });
  } catch (error) {
    console.error("createVendorForSecretary:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

/**
 * Secretary: delete vendor
 * DELETE /api/secretary/vendors/:vendorId
 */
const updateVendorForSecretary = async (req, res) => {
  try {
    const communityHandle = req.user?.communName ? String(req.user.communName).trim().toLowerCase() : "";
    if (!communityHandle) {
      return res.status(400).json({ success: false, message: "Set your Commun name first." });
    }

    const vendor = await Vendor.findOne({
      _id: req.params.vendorId,
      communityCommunName: communityHandle,
    });
    if (!vendor) return res.status(404).json({ success: false, message: "Vendor not found." });

    const category = req.body?.category !== undefined
      ? normalizeCategory(req.body.category)
      : vendor.category;
    const name = req.body?.name !== undefined
      ? normalizeOptional(req.body.name)
      : vendor.name;
    const phone = req.body?.phone !== undefined
      ? normalizeOptional(req.body.phone)
      : vendor.phone;
    const email = req.body?.email !== undefined
      ? normalizeOptional(req.body.email).toLowerCase()
      : vendor.email;
    const service = req.body?.service !== undefined
      ? normalizeOptional(req.body.service)
      : vendor.service;
    const description = req.body?.description !== undefined
      ? sanitizeBusinessDescriptionHtml(req.body.description)
      : vendor.description;

    if (!category) return res.status(400).json({ success: false, message: "Category is required." });
    if (!name) return res.status(400).json({ success: false, message: "Vendor name is required." });
    if (!phone && !email) {
      return res.status(400).json({ success: false, message: "Phone or email is required." });
    }

    const profileImageFile = req.files?.profileImage?.[0];
    if (profileImageFile && !profileImageFile.mimetype?.startsWith("image/")) {
      return res.status(400).json({ success: false, message: "Profile photo must be an image." });
    }
    if (profileImageFile) {
      if (vendor.profileImageUrl) await deleteS3AssetByUrl(vendor.profileImageUrl);
      const uploaded = await uploadBufferToS3(profileImageFile, S3_FOLDERS.VENDOR_PROFILE);
      vendor.profileImageUrl = uploaded.url;
      vendor.profileImagePublicId = uploaded.public_id;
    } else if (req.body?.removeProfileImage === "true" || req.body?.removeProfileImage === true) {
      if (vendor.profileImageUrl) await deleteS3AssetByUrl(vendor.profileImageUrl);
      vendor.profileImageUrl = "";
      vendor.profileImagePublicId = "";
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
      const keptDocuments = [];
      for (const document of vendor.documents || []) {
        if (removeSet.has(String(document.publicId)) || removeSet.has(String(document._id))) {
          await deleteS3AssetByUrl(document.url);
        } else {
          keptDocuments.push(document);
        }
      }
      vendor.documents = keptDocuments;
    }

    for (const file of req.files?.documents || []) {
      const uploaded = await uploadBufferToS3(file, S3_FOLDERS.VENDOR_DOCUMENT);
      vendor.documents.push({
        name: file.originalname || "Document",
        url: uploaded.url,
        publicId: uploaded.public_id,
        mimeType: file.mimetype || "application/octet-stream",
        size: file.size || 0,
      });
    }

    vendor.category = category;
    vendor.name = name;
    vendor.phone = phone;
    vendor.email = email;
    vendor.service = service;
    vendor.description = description;
    await vendor.save();

    return res.status(200).json({
      success: true,
      message: "Vendor updated.",
      data: { vendor },
    });
  } catch (error) {
    console.error("updateVendorForSecretary:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

/**
 * Secretary: delete vendor
 * DELETE /api/secretary/vendors/:vendorId
 */
const deleteVendorForSecretary = async (req, res) => {
  try {
    const communityHandle = req.user?.communName ? String(req.user.communName).trim().toLowerCase() : "";
    if (!communityHandle) {
      return res.status(400).json({ success: false, message: "Set your Commun name first." });
    }

    const { vendorId } = req.params;
    const vendor = await Vendor.findOne({ _id: vendorId, communityCommunName: communityHandle });
    if (!vendor) return res.status(404).json({ success: false, message: "Vendor not found." });

    if (vendor.profileImageUrl) await deleteS3AssetByUrl(vendor.profileImageUrl);
    for (const document of vendor.documents || []) {
      await deleteS3AssetByUrl(document.url);
    }

    await vendor.deleteOne();
    return res.status(200).json({
      success: true,
      message: "Vendor deleted.",
      data: { vendorId },
    });
  } catch (error) {
    console.error("deleteVendorForSecretary:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

/**
 * Community (customer/provider/secretary): visiting-card list
 * GET /api/vendors/community
 */
const getCommunityVendors = async (req, res) => {
  try {
    const communityHandle = getVendorCommunityHandle(req.user);
    if (!communityHandle) {
      return res.status(200).json({
        success: true,
        data: { categories: [], vendorsByCategory: {}, communityCommunName: null, needsCommunity: true },
      });
    }

    const search = normalizeOptional(req.query?.search).slice(0, 80);
    const query = { communityCommunName: communityHandle };
    if (search) {
      const safeSearch = escapeRegex(search);
      query.$or = ["name", "category", "service", "phone", "email"].map((field) => ({
        [field]: { $regex: safeSearch, $options: "i" },
      }));
    }

    const vendors = await Vendor.find(query)
      .sort({ category: 1, createdAt: -1 })
      .lean();
    const vendorsByCategory = vendors.reduce((acc, v) => {
      const key = v.category || "Other";
      if (!acc[key]) acc[key] = [];
      acc[key].push(v);
      return acc;
    }, {});
    const categories = Object.keys(vendorsByCategory).sort((a, b) => a.localeCompare(b));

    return res.status(200).json({
      success: true,
      data: { categories, vendorsByCategory, communityCommunName: communityHandle, needsCommunity: false },
    });
  } catch (error) {
    console.error("getCommunityVendors:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

const syncVendorRatingStats = async (vendorId) => {
  const [stats] = await VendorReview.aggregate([
    { $match: { vendor: vendorId } },
    {
      $group: {
        _id: "$vendor",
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

  await Vendor.updateOne(
    { _id: vendorId },
    { $set: { averageRating, totalReviews } }
  );

  return { averageRating, totalReviews };
};

const listVendorReviews = async (req, res) => {
  try {
    const communityHandle = getVendorCommunityHandle(req.user);
    if (!communityHandle) {
      return res.status(400).json({ success: false, message: "Join a community first." });
    }

    const vendor = await Vendor.findOne({
      _id: req.params.vendorId,
      communityCommunName: communityHandle,
    })
      .select("_id averageRating totalReviews")
      .lean();

    if (!vendor) {
      return res.status(404).json({ success: false, message: "Vendor not found." });
    }

    const reviews = await VendorReview.find({ vendor: vendor._id })
      .sort({ createdAt: -1 })
      .populate("user", "firstName lastName profileImage flatNumber")
      .lean();

    return res.status(200).json({
      success: true,
      data: {
        reviews,
        averageRating: vendor.averageRating || 0,
        totalReviews: vendor.totalReviews || 0,
      },
    });
  } catch (error) {
    console.error("listVendorReviews:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

const upsertVendorReview = async (req, res) => {
  try {
    const communityHandle = getVendorCommunityHandle(req.user);
    if (!communityHandle) {
      return res.status(400).json({ success: false, message: "Join a community first." });
    }

    const vendor = await Vendor.findOne({
      _id: req.params.vendorId,
      communityCommunName: communityHandle,
    })
      .select("_id communityCommunName")
      .lean();

    if (!vendor) {
      return res.status(404).json({ success: false, message: "Vendor not found." });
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

    const review = await VendorReview.findOneAndUpdate(
      { vendor: vendor._id, user: req.user._id },
      {
        $set: {
          communityCommunName: communityHandle,
          rating: rating !== null ? Math.round(rating) : null,
          comment,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).populate("user", "firstName lastName profileImage flatNumber");

    const stats = await syncVendorRatingStats(vendor._id);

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
    console.error("upsertVendorReview:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

const deleteVendorReview = async (req, res) => {
  try {
    const communityHandle = getVendorCommunityHandle(req.user);
    if (!communityHandle) {
      return res.status(400).json({ success: false, message: "Join a community first." });
    }

    const review = await VendorReview.findOne({
      _id: req.params.reviewId,
      vendor: req.params.vendorId,
    });

    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found." });
    }

    const isOwner = String(review.user) === String(req.user._id);
    const isMod =
      ["admin", "secretary"].includes(req.user.role) &&
      review.communityCommunName === communityHandle;

    if (!isOwner && !isMod) {
      return res.status(403).json({ success: false, message: "Not allowed to delete this review." });
    }

    await VendorReview.deleteOne({ _id: review._id });
    const stats = await syncVendorRatingStats(review.vendor);

    return res.status(200).json({
      success: true,
      message: "Review deleted.",
      data: {
        averageRating: stats.averageRating,
        totalReviews: stats.totalReviews,
      },
    });
  } catch (error) {
    console.error("deleteVendorReview:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export {
  listVendorCategoriesForSecretary,
  listVendorsForSecretary,
  createVendorForSecretary,
  updateVendorForSecretary,
  deleteVendorForSecretary,
  getCommunityVendors,
  listVendorReviews,
  upsertVendorReview,
  deleteVendorReview,
};
