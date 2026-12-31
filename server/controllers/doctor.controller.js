import DoctorSpecialization from "../models/doctorSpecialization.model.js";
import Doctor from "../models/doctor.model.js";
import DoctorReview from "../models/doctorReview.model.js";
import {
  S3_FOLDERS,
  uploadBufferToS3,
  deleteS3AssetByUrl,
} from "../utils/s3Upload.js";
import { recordAnalyticsEvent } from "../utils/analyticsRecorder.js";

const normalizeOptional = (value) => String(value ?? "").trim();

const parseBoolean = (value, fallback = false) => {
  if (value === true || value === 1 || value === "true" || value === "1" || value === "yes") return true;
  if (value === false || value === 0 || value === "false" || value === "0" || value === "no") return false;
  return fallback;
};

const getSecretaryCommunity = (req) =>
  req.user?.communName ? String(req.user.communName).trim().toLowerCase() : "";

const getMemberCommunity = (user) => {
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

const publicDoctor = (doctor) => {
  const plain = typeof doctor.toObject === "function" ? doctor.toObject() : { ...doctor };
  return {
    _id: plain._id,
    communityCommunName: plain.communityCommunName,
    doctorName: plain.doctorName,
    specialization: plain.specialization,
    otherContactDetails: plain.otherContactDetails,
    address: plain.address,
    hospitalName: plain.hospitalName,
    hospitalAddress: plain.hospitalAddress,
    clinicName: plain.clinicName,
    clinicAddress: plain.clinicAddress,
    designation: plain.designation,
    homeVisit: plain.homeVisit,
    homeVisitMark: plain.homeVisitMark,
    accolades: plain.accolades,
    additionalInformation: plain.additionalInformation,
    practicing: plain.practicing,
    photoUrl: plain.photoUrl,
    status: plain.status,
    averageRating: plain.averageRating,
    totalReviews: plain.totalReviews,
    profileViews: plain.profileViews,
    contactClicks: plain.contactClicks,
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
};

export const listDoctorSpecializationsAdmin = async (req, res) => {
  try {
    const search = normalizeOptional(req.query.search).slice(0, 100);
    const query = search
      ? { name: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }
      : {};
    const specializations = await DoctorSpecialization.find(query)
      .sort({ sortOrder: 1, name: 1 })
      .lean();
    return res.status(200).json({ success: true, data: { specializations } });
  } catch (error) {
    console.error("listDoctorSpecializationsAdmin:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const createDoctorSpecializationAdmin = async (req, res) => {
  try {
    const name = normalizeOptional(req.body?.name);
    if (!name) return res.status(400).json({ success: false, message: "Specialization name is required." });
    const specialization = await DoctorSpecialization.create({
      name,
      description: normalizeOptional(req.body?.description).slice(0, 500),
      sortOrder: Number.isFinite(Number(req.body?.sortOrder)) ? Number(req.body.sortOrder) : 0,
      isActive: req.body?.isActive !== false,
    });
    return res.status(201).json({
      success: true,
      message: "Doctor specialization created.",
      data: { specialization },
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(400).json({ success: false, message: "This specialization already exists." });
    }
    console.error("createDoctorSpecializationAdmin:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const updateDoctorSpecializationAdmin = async (req, res) => {
  try {
    const specialization = await DoctorSpecialization.findById(req.params.specializationId);
    if (!specialization) {
      return res.status(404).json({ success: false, message: "Specialization not found." });
    }
    const oldName = specialization.name;
    if (req.body?.name !== undefined) specialization.name = normalizeOptional(req.body.name);
    if (req.body?.description !== undefined) specialization.description = normalizeOptional(req.body.description).slice(0, 500);
    if (req.body?.sortOrder !== undefined) specialization.sortOrder = Number(req.body.sortOrder) || 0;
    if (req.body?.isActive !== undefined) {
      specialization.isActive = parseBoolean(req.body.isActive, specialization.isActive);
    }
    await specialization.save();
    if (specialization.name !== oldName) {
      await Doctor.updateMany(
        { specialization: oldName },
        { $set: { specialization: specialization.name, updatedBy: req.user._id } }
      );
    }
    return res.status(200).json({
      success: true,
      message: "Doctor specialization updated.",
      data: { specialization },
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(400).json({ success: false, message: "This specialization already exists." });
    }
    console.error("updateDoctorSpecializationAdmin:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const listDoctorSpecializations = async (req, res) => {
  try {
    const specializations = await DoctorSpecialization.find({ isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .lean();
    return res.status(200).json({ success: true, data: { specializations } });
  } catch (error) {
    console.error("listDoctorSpecializations:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const listDoctorsBySpecializationAdmin = async (req, res) => {
  try {
    const specialization = await DoctorSpecialization.findById(req.params.specializationId).lean();
    if (!specialization) {
      return res.status(404).json({ success: false, message: "Specialization not found." });
    }
    const doctors = await Doctor.find({ specialization: specialization.name })
      .sort({ communityCommunName: 1, doctorName: 1 })
      .lean();
    return res.status(200).json({
      success: true,
      data: {
        specialization,
        doctors,
        counts: {
          total: doctors.length,
          active: doctors.filter((doctor) => doctor.status === "active").length,
          practicing: doctors.filter((doctor) => doctor.practicing).length,
          homeVisit: doctors.filter((doctor) => doctor.homeVisit).length,
        },
      },
    });
  } catch (error) {
    console.error("listDoctorsBySpecializationAdmin:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const updateDoctorAdmin = async (req, res) => {
  try {
    const doctor = await Doctor.findById(req.params.doctorId);
    if (!doctor) return res.status(404).json({ success: false, message: "Doctor not found." });
    if (req.body?.status !== undefined) {
      const status = normalizeOptional(req.body.status).toLowerCase();
      if (!["active", "inactive", "pending", "rejected"].includes(status)) {
        return res.status(400).json({ success: false, message: "Invalid doctor status." });
      }
      doctor.status = status;
    }
    if (req.body?.practicing !== undefined) doctor.practicing = parseBoolean(req.body.practicing, doctor.practicing);
    if (req.body?.homeVisit !== undefined) doctor.homeVisit = parseBoolean(req.body.homeVisit, doctor.homeVisit);
    doctor.updatedBy = req.user._id;
    await doctor.save();
    return res.status(200).json({ success: true, message: "Doctor updated.", data: { doctor } });
  } catch (error) {
    console.error("updateDoctorAdmin:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

const validateDoctorPayload = async (req, existing = null) => {
  const specialization = req.body?.specialization !== undefined
    ? normalizeOptional(req.body.specialization)
    : existing?.specialization || "";
  const doctorName = req.body?.doctorName !== undefined
    ? normalizeOptional(req.body.doctorName)
    : existing?.doctorName || "";
  const contactNumber = req.body?.contactNumber !== undefined
    ? normalizeOptional(req.body.contactNumber)
    : existing?.contactNumber || "";

  if (!specialization) throw Object.assign(new Error("Specialization is required."), { status: 400 });
  if (!doctorName) throw Object.assign(new Error("Doctor name is required."), { status: 400 });
  if (!contactNumber) throw Object.assign(new Error("Contact number is required."), { status: 400 });

  const validSpecialization = await DoctorSpecialization.findOne({
    name: specialization,
    isActive: true,
  }).lean();
  if (!validSpecialization) {
    throw Object.assign(new Error("Invalid or disabled specialization."), { status: 400 });
  }

  const status = req.body?.status !== undefined
    ? normalizeOptional(req.body.status).toLowerCase()
    : existing?.status || "active";
  if (!["active", "inactive", "pending", "rejected"].includes(status)) {
    throw Object.assign(new Error("Invalid doctor status."), { status: 400 });
  }

  return {
    specialization,
    doctorName,
    contactNumber,
    otherContactDetails: req.body?.otherContactDetails !== undefined
      ? normalizeOptional(req.body.otherContactDetails).slice(0, 500)
      : existing?.otherContactDetails || "",
    address: req.body?.address !== undefined
      ? normalizeOptional(req.body.address).slice(0, 500)
      : existing?.address || "",
    hospitalName: req.body?.hospitalName !== undefined
      ? normalizeOptional(req.body.hospitalName).slice(0, 200)
      : existing?.hospitalName || "",
    hospitalAddress: req.body?.hospitalAddress !== undefined
      ? normalizeOptional(req.body.hospitalAddress).slice(0, 500)
      : existing?.hospitalAddress || "",
    clinicName: req.body?.clinicName !== undefined
      ? normalizeOptional(req.body.clinicName).slice(0, 200)
      : existing?.clinicName || "",
    clinicAddress: req.body?.clinicAddress !== undefined
      ? normalizeOptional(req.body.clinicAddress).slice(0, 500)
      : existing?.clinicAddress || "",
    designation: req.body?.designation !== undefined
      ? normalizeOptional(req.body.designation).slice(0, 200)
      : existing?.designation || "",
    homeVisit: req.body?.homeVisit !== undefined
      ? parseBoolean(req.body.homeVisit, existing?.homeVisit || false)
      : existing?.homeVisit || false,
    homeVisitMark: req.body?.homeVisitMark !== undefined
      ? normalizeOptional(req.body.homeVisitMark).slice(0, 120)
      : existing?.homeVisitMark || "",
    accolades: req.body?.accolades !== undefined
      ? normalizeOptional(req.body.accolades).slice(0, 2000)
      : existing?.accolades || "",
    additionalInformation: req.body?.additionalInformation !== undefined
      ? normalizeOptional(req.body.additionalInformation).slice(0, 5000)
      : existing?.additionalInformation || "",
    practicing: req.body?.practicing !== undefined
      ? parseBoolean(req.body.practicing, existing?.practicing ?? true)
      : existing?.practicing ?? true,
    status,
  };
};

export const listDoctorsForSecretary = async (req, res) => {
  try {
    const communityHandle = getSecretaryCommunity(req);
    if (!communityHandle) {
      return res.status(200).json({
        success: true,
        data: {
          doctors: [],
          specializations: [],
          needsCommunName: true,
          communityCommunName: null,
        },
      });
    }
    const [doctors, specializations] = await Promise.all([
      Doctor.find({ communityCommunName: communityHandle }).sort({ createdAt: -1 }).lean(),
      DoctorSpecialization.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
    ]);
    return res.status(200).json({
      success: true,
      data: {
        doctors,
        specializations,
        needsCommunName: false,
        communityCommunName: communityHandle,
      },
    });
  } catch (error) {
    console.error("listDoctorsForSecretary:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const createDoctorForSecretary = async (req, res) => {
  try {
    const communityHandle = getSecretaryCommunity(req);
    if (!communityHandle) return res.status(400).json({ success: false, message: "Set your Commun name first." });
    const data = await validateDoctorPayload(req);

    let photoUrl = "";
    let photoPublicId = "";
    if (req.file) {
      if (!req.file.mimetype?.startsWith("image/")) {
        return res.status(400).json({ success: false, message: "Doctor photo must be an image." });
      }
      const uploaded = await uploadBufferToS3(req.file, S3_FOLDERS.DOCTOR_PHOTO);
      photoUrl = uploaded.url;
      photoPublicId = uploaded.public_id;
    }

    const doctor = await Doctor.create({
      ...data,
      communityCommunName: communityHandle,
      photoUrl,
      photoPublicId,
      createdBy: req.user._id,
      updatedBy: req.user._id,
    });
    return res.status(201).json({
      success: true,
      message: "Doctor created.",
      data: { doctor },
    });
  } catch (error) {
    if (error?.status) return res.status(error.status).json({ success: false, message: error.message });
    console.error("createDoctorForSecretary:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const updateDoctorForSecretary = async (req, res) => {
  try {
    const communityHandle = getSecretaryCommunity(req);
    const doctor = await Doctor.findOne({
      _id: req.params.doctorId,
      communityCommunName: communityHandle,
    });
    if (!doctor) return res.status(404).json({ success: false, message: "Doctor not found." });
    const data = await validateDoctorPayload(req, doctor);

    if (req.file) {
      if (!req.file.mimetype?.startsWith("image/")) {
        return res.status(400).json({ success: false, message: "Doctor photo must be an image." });
      }
      if (doctor.photoUrl) await deleteS3AssetByUrl(doctor.photoUrl);
      const uploaded = await uploadBufferToS3(req.file, S3_FOLDERS.DOCTOR_PHOTO);
      doctor.photoUrl = uploaded.url;
      doctor.photoPublicId = uploaded.public_id;
    } else if (req.body?.removePhoto === "true" || req.body?.removePhoto === true) {
      if (doctor.photoUrl) await deleteS3AssetByUrl(doctor.photoUrl);
      doctor.photoUrl = "";
      doctor.photoPublicId = "";
    }

    Object.assign(doctor, data);
    doctor.updatedBy = req.user._id;
    await doctor.save();
    return res.status(200).json({
      success: true,
      message: "Doctor updated.",
      data: { doctor },
    });
  } catch (error) {
    if (error?.status) return res.status(error.status).json({ success: false, message: error.message });
    console.error("updateDoctorForSecretary:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const deleteDoctorForSecretary = async (req, res) => {
  try {
    const communityHandle = getSecretaryCommunity(req);
    const doctor = await Doctor.findOne({
      _id: req.params.doctorId,
      communityCommunName: communityHandle,
    });
    if (!doctor) return res.status(404).json({ success: false, message: "Doctor not found." });
    if (doctor.photoUrl) await deleteS3AssetByUrl(doctor.photoUrl);
    await doctor.deleteOne();
    return res.status(200).json({
      success: true,
      message: "Doctor deleted.",
      data: { doctorId: req.params.doctorId },
    });
  } catch (error) {
    console.error("deleteDoctorForSecretary:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const listCommunityDoctors = async (req, res) => {
  try {
    const communityHandle = getMemberCommunity(req.user);
    if (!communityHandle) {
      return res.status(200).json({
        success: true,
        data: { doctors: [], specializations: [], needsCommunity: true, communityCommunName: null },
      });
    }

    const specialization = normalizeOptional(req.query.specialization);
    const search = normalizeOptional(req.query.search).slice(0, 80);
    const query = {
      communityCommunName: communityHandle,
      status: "active",
    };
    if (specialization) query.specialization = specialization;
    if (search) {
      const safe = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { doctorName: { $regex: safe, $options: "i" } },
        { specialization: { $regex: safe, $options: "i" } },
        { hospitalName: { $regex: safe, $options: "i" } },
        { clinicName: { $regex: safe, $options: "i" } },
        { address: { $regex: safe, $options: "i" } },
      ];
    }

    const [doctors, specializations] = await Promise.all([
      Doctor.find(query).sort({ practicing: -1, doctorName: 1 }).lean(),
      DoctorSpecialization.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
    ]);
    return res.status(200).json({
      success: true,
      data: {
        doctors: doctors.map(publicDoctor),
        specializations,
        needsCommunity: false,
        communityCommunName: communityHandle,
      },
    });
  } catch (error) {
    console.error("listCommunityDoctors:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const getCommunityDoctor = async (req, res) => {
  try {
    const communityHandle = getMemberCommunity(req.user);
    const doctor = await Doctor.findOne({
      _id: req.params.doctorId,
      communityCommunName: communityHandle,
      status: "active",
    }).lean();
    if (!doctor) return res.status(404).json({ success: false, message: "Doctor not found." });

    await recordAnalyticsEvent({
      eventType: "profile_view",
      platform: "web",
      userId: req.user?._id || null,
      entityType: "doctor",
      entityId: doctor._id,
      communityCommunName: communityHandle,
      route: req.originalUrl || `/community/doctors/${doctor._id}`,
      source: "doctor",
    });
    await Doctor.updateOne({ _id: doctor._id }, { $inc: { profileViews: 1 } });
    return res.status(200).json({
      success: true,
      data: { doctor: publicDoctor(doctor) },
    });
  } catch (error) {
    console.error("getCommunityDoctor:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const contactCommunityDoctor = async (req, res) => {
  try {
    const communityHandle = getMemberCommunity(req.user);
    const doctor = await Doctor.findOne({
      _id: req.params.doctorId,
      communityCommunName: communityHandle,
      status: "active",
    }).lean();
    if (!doctor) return res.status(404).json({ success: false, message: "Doctor not found." });

    await Doctor.updateOne({ _id: doctor._id }, { $inc: { contactClicks: 1 } });
    await recordAnalyticsEvent({
      eventType: "contact_click",
      platform: "web",
      userId: req.user?._id || null,
      entityType: "doctor",
      entityId: doctor._id,
      communityCommunName: communityHandle,
      route: req.originalUrl || `/community/doctors/${doctor._id}`,
      source: "call",
    });
    return res.status(200).json({
      success: true,
      data: { phone: doctor.contactNumber },
    });
  } catch (error) {
    console.error("contactCommunityDoctor:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

const syncDoctorRatingStats = async (doctorId) => {
  const [stats] = await DoctorReview.aggregate([
    { $match: { doctor: doctorId } },
    {
      $group: {
        _id: "$doctor",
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

  await Doctor.updateOne(
    { _id: doctorId },
    { $set: { averageRating, totalReviews } }
  );

  return { averageRating, totalReviews };
};

export const listDoctorReviews = async (req, res) => {
  try {
    const communityHandle = getMemberCommunity(req.user);
    if (!communityHandle) {
      return res.status(400).json({ success: false, message: "Join a community first." });
    }

    const doctor = await Doctor.findOne({
      _id: req.params.doctorId,
      communityCommunName: communityHandle,
      status: "active",
    })
      .select("_id averageRating totalReviews")
      .lean();

    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found." });
    }

    const reviews = await DoctorReview.find({ doctor: doctor._id })
      .sort({ createdAt: -1 })
      .populate("user", "firstName lastName profileImage flatNumber")
      .lean();

    return res.status(200).json({
      success: true,
      data: {
        reviews,
        averageRating: doctor.averageRating || 0,
        totalReviews: doctor.totalReviews || 0,
      },
    });
  } catch (error) {
    console.error("listDoctorReviews:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const upsertDoctorReview = async (req, res) => {
  try {
    const communityHandle = getMemberCommunity(req.user);
    if (!communityHandle) {
      return res.status(400).json({ success: false, message: "Join a community first." });
    }

    const doctor = await Doctor.findOne({
      _id: req.params.doctorId,
      communityCommunName: communityHandle,
      status: "active",
    })
      .select("_id communityCommunName")
      .lean();

    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found." });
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

    const review = await DoctorReview.findOneAndUpdate(
      { doctor: doctor._id, user: req.user._id },
      {
        $set: {
          communityCommunName: communityHandle,
          rating: rating !== null ? Math.round(rating) : null,
          comment,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).populate("user", "firstName lastName profileImage flatNumber");

    const stats = await syncDoctorRatingStats(doctor._id);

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
    console.error("upsertDoctorReview:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

export const deleteDoctorReview = async (req, res) => {
  try {
    const communityHandle = getMemberCommunity(req.user);
    if (!communityHandle) {
      return res.status(400).json({ success: false, message: "Join a community first." });
    }

    const review = await DoctorReview.findOne({
      _id: req.params.reviewId,
      doctor: req.params.doctorId,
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

    await DoctorReview.deleteOne({ _id: review._id });
    const stats = await syncDoctorRatingStats(review.doctor);

    return res.status(200).json({
      success: true,
      message: "Review deleted.",
      data: {
        averageRating: stats.averageRating,
        totalReviews: stats.totalReviews,
      },
    });
  } catch (error) {
    console.error("deleteDoctorReview:", error.message);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};
