import express from "express";
import { protect, isAdmin, isSecretary } from "../middlewares/user.middleware.js";
import { doctorPhotoUpload } from "../middlewares/doctorUpload.js";
import {
  listDoctorSpecializationsAdmin,
  createDoctorSpecializationAdmin,
  updateDoctorSpecializationAdmin,
  listDoctorsBySpecializationAdmin,
  updateDoctorAdmin,
  listDoctorSpecializations,
  listDoctorsForSecretary,
  createDoctorForSecretary,
  updateDoctorForSecretary,
  deleteDoctorForSecretary,
  listCommunityDoctors,
  getCommunityDoctor,
  contactCommunityDoctor,
  listDoctorReviews,
  upsertDoctorReview,
  deleteDoctorReview,
} from "../controllers/doctor.controller.js";

const router = express.Router();

router.get("/specializations", protect, listDoctorSpecializations);

router.get("/admin/specializations", protect, isAdmin, listDoctorSpecializationsAdmin);
router.post("/admin/specializations", protect, isAdmin, createDoctorSpecializationAdmin);
router.put("/admin/specializations/:specializationId", protect, isAdmin, updateDoctorSpecializationAdmin);
router.get("/admin/specializations/:specializationId/doctors", protect, isAdmin, listDoctorsBySpecializationAdmin);
router.patch("/admin/doctors/:doctorId", protect, isAdmin, updateDoctorAdmin);

router.get("/secretary", protect, isSecretary, listDoctorsForSecretary);
router.post("/secretary", protect, isSecretary, doctorPhotoUpload, createDoctorForSecretary);
router.put("/secretary/:doctorId", protect, isSecretary, doctorPhotoUpload, updateDoctorForSecretary);
router.delete("/secretary/:doctorId", protect, isSecretary, deleteDoctorForSecretary);

router.get("/community", protect, listCommunityDoctors);
router.get("/community/:doctorId", protect, getCommunityDoctor);
router.post("/community/:doctorId/contact", protect, contactCommunityDoctor);
router.get("/community/:doctorId/reviews", protect, listDoctorReviews);
router.post("/community/:doctorId/reviews", protect, upsertDoctorReview);
router.delete("/community/:doctorId/reviews/:reviewId", protect, deleteDoctorReview);

export default router;
