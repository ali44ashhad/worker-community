import express from "express";
import { protect, isAdmin, isSecretary } from "../middlewares/user.middleware.js";
import { homeHelpUpload } from "../middlewares/homeHelpUpload.js";
import {
  listHomeHelpCategoriesAdmin,
  createHomeHelpCategoryAdmin,
  updateHomeHelpCategoryAdmin,
  listHomeHelpProfilesByCategoryAdmin,
  updateHomeHelpProfileAdmin,
  listHomeHelpCategories,
  listHomeHelpForSecretary,
  createHomeHelpForSecretary,
  updateHomeHelpForSecretary,
  deleteHomeHelpForSecretary,
  listCommunityHomeHelp,
  getCommunityHomeHelpProfile,
  contactHomeHelpProfile,
  listHomeHelpReviews,
  upsertHomeHelpReview,
  deleteHomeHelpReview,
} from "../controllers/homeHelp.controller.js";

const router = express.Router();

router.get("/categories", protect, listHomeHelpCategories);

router.get("/admin/categories", protect, isAdmin, listHomeHelpCategoriesAdmin);
router.post("/admin/categories", protect, isAdmin, createHomeHelpCategoryAdmin);
router.put("/admin/categories/:categoryId", protect, isAdmin, updateHomeHelpCategoryAdmin);
router.get("/admin/categories/:categoryId/profiles", protect, isAdmin, listHomeHelpProfilesByCategoryAdmin);
router.patch("/admin/profiles/:profileId", protect, isAdmin, homeHelpUpload, updateHomeHelpProfileAdmin);

router.get("/secretary", protect, isSecretary, listHomeHelpForSecretary);
router.post("/secretary", protect, isSecretary, homeHelpUpload, createHomeHelpForSecretary);
router.put("/secretary/:profileId", protect, isSecretary, homeHelpUpload, updateHomeHelpForSecretary);
router.delete("/secretary/:profileId", protect, isSecretary, deleteHomeHelpForSecretary);

router.get("/community", protect, listCommunityHomeHelp);
router.get("/community/:profileId", protect, getCommunityHomeHelpProfile);
router.post("/community/:profileId/contact", protect, contactHomeHelpProfile);
router.get("/community/:profileId/reviews", protect, listHomeHelpReviews);
router.post("/community/:profileId/reviews", protect, upsertHomeHelpReview);
router.delete("/community/:profileId/reviews/:reviewId", protect, deleteHomeHelpReview);

export default router;
