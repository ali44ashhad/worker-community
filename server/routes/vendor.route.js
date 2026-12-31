import express from "express";
import { protect } from "../middlewares/user.middleware.js";
import {
  getCommunityVendors,
  listVendorReviews,
  upsertVendorReview,
  deleteVendorReview,
} from "../controllers/vendor.controller.js";

const router = express.Router();

router.get("/community", protect, getCommunityVendors);
router.get("/community/:vendorId/reviews", protect, listVendorReviews);
router.post("/community/:vendorId/reviews", protect, upsertVendorReview);
router.delete("/community/:vendorId/reviews/:reviewId", protect, deleteVendorReview);

export default router;

