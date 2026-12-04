import express from "express";
import { 
    getAdminDashboardStats, 
    getAllProviders,
    updateProviderDetails,
    updateProviderUserDetails,
    getAllServices,
    updateServiceDetails,
    deleteServiceImage,
    setServiceCoverImage,
    deleteServicePDF,
    getCategoryClicks,
    getProviderClicks,
    getAllUsers,
    updateUserStatus,
    getUserByIdAdmin,
    updateUserCommunityAdmin,
    getAllCategoriesAdmin,
    createCategoryAdmin,
    updateCategoryAdmin,
    updateCategoryStatusAdmin,
    getSecretaries,
    updateSecretaryDetails,
    createSecretary,
    getAccountDeletionReasons,
    deleteAccountDeletionReason
} from "../controllers/admin.controller.js";
import {
    listAllAdmin,
    createCommunity,
    toggleCommunity,
    deleteCommunity,
} from "../controllers/adminInterestCommunity.controller.js";
import {
    listReviewsAdmin,
    updateReviewAdmin,
    deleteReviewAdmin,
} from "../controllers/reviewModeration.controller.js";
import {
    listBannersAdmin,
    createBannerAdmin,
    updateBannerStatusAdmin,
    deleteBannerAdmin,
} from "../controllers/banner.controller.js";
import {
    listLocalitiesAdmin,
    createLocalityAdmin,
    updateLocalityAdmin,
    deleteLocalityAdmin,
} from "../controllers/locality.controller.js";
import {
    listBusinessCategoriesAdmin,
    createBusinessCategoryAdmin,
    updateBusinessCategoryAdmin,
    updateBusinessCategoryStatusAdmin,
} from "../controllers/localBusiness.controller.js";
import { protect, isAdmin } from "../middlewares/user.middleware.js";
import upload from "../middlewares/multer.js";
import { createAnnouncement, listAnnouncements } from "../controllers/announcement.controller.js";

const router = express.Router();

router.get("/announcements", protect, isAdmin, listAnnouncements);
router.post("/announcements", protect, isAdmin, createAnnouncement);

router.get(
    "/dashboard-stats",
    protect,
    isAdmin, 
    getAdminDashboardStats
);

router.get(
    "/all-providers",
    protect,
    isAdmin,
    getAllProviders
);

router.put(
    "/update-provider/:providerId",
    protect,
    isAdmin,
    updateProviderDetails
);

router.put(
    "/update-provider-user/:providerId",
    protect,
    isAdmin,
    updateProviderUserDetails
);

router.get(
    "/all-users",
    protect,
    isAdmin,
    getAllUsers
);

router.patch(
    "/user-status/:userId",
    protect,
    isAdmin,
    updateUserStatus
);

router.get(
    "/users/:userId",
    protect,
    isAdmin,
    getUserByIdAdmin
);

router.patch(
    "/users/:userId/community",
    protect,
    isAdmin,
    updateUserCommunityAdmin
);

router.get(
    "/all-services",
    protect,
    isAdmin,
    getAllServices
);

router.put(
    "/update-service/:serviceId",
    protect,
    isAdmin,
    upload.any(),
    updateServiceDetails
);

router.delete(
    "/service/:serviceId/image",
    protect,
    isAdmin,
    deleteServiceImage
);

router.patch(
    "/service/:serviceId/cover-image",
    protect,
    isAdmin,
    setServiceCoverImage
);

router.delete(
    "/service/:serviceId/pdf",
    protect,
    isAdmin,
    deleteServicePDF
);

router.get(
    "/category-clicks",
    protect,
    isAdmin,
    getCategoryClicks
);

router.get(
    "/provider-clicks",
    protect,
    isAdmin,
    getProviderClicks
);

router.get(
    "/secretaries",
    protect,
    isAdmin,
    getSecretaries
);

router.post(
    "/secretaries",
    protect,
    isAdmin,
    createSecretary
);

router.patch(
    "/secretaries/:userId",
    protect,
    isAdmin,
    updateSecretaryDetails
);

// ========================== CATEGORY MANAGEMENT (Admin) ==========================
router.get(
    "/categories",
    protect,
    isAdmin,
    getAllCategoriesAdmin
);

router.post(
    "/categories",
    protect,
    isAdmin,
    createCategoryAdmin
);

router.put(
    "/categories/:categoryId",
    protect,
    isAdmin,
    updateCategoryAdmin
);

router.patch(
    "/categories/:categoryId/status",
    protect,
    isAdmin,
    updateCategoryStatusAdmin
);

router.get("/interest-communities", protect, isAdmin, listAllAdmin);
router.post("/interest-communities", protect, isAdmin, createCommunity);
router.patch("/interest-communities/:id/toggle", protect, isAdmin, toggleCommunity);
router.delete("/interest-communities/:id", protect, isAdmin, deleteCommunity);

router.get("/reviews", protect, isAdmin, listReviewsAdmin);
router.put("/reviews/:commentId", protect, isAdmin, updateReviewAdmin);
router.delete("/reviews/:commentId", protect, isAdmin, deleteReviewAdmin);

router.get("/banners", protect, isAdmin, listBannersAdmin);
router.post("/banners", protect, isAdmin, upload.single("image"), createBannerAdmin);
router.patch("/banners/:bannerId/status", protect, isAdmin, updateBannerStatusAdmin);
router.delete("/banners/:bannerId", protect, isAdmin, deleteBannerAdmin);

router.get("/localities", protect, isAdmin, listLocalitiesAdmin);
router.post("/localities", protect, isAdmin, createLocalityAdmin);
router.patch("/localities/:localityId", protect, isAdmin, updateLocalityAdmin);
router.delete("/localities/:localityId", protect, isAdmin, deleteLocalityAdmin);

router.get("/business-categories", protect, isAdmin, listBusinessCategoriesAdmin);
router.post("/business-categories", protect, isAdmin, createBusinessCategoryAdmin);
router.put("/business-categories/:categoryId", protect, isAdmin, updateBusinessCategoryAdmin);
router.patch(
    "/business-categories/:categoryId/status",
    protect,
    isAdmin,
    updateBusinessCategoryStatusAdmin
);

router.get("/deletion-reasons", protect, isAdmin, getAccountDeletionReasons);
router.delete("/deletion-reasons/:id", protect, isAdmin, deleteAccountDeletionReason);

export default router;