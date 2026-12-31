import express from "express";
import { protect, isAdmin } from "../middlewares/user.middleware.js";
import { createAnalyticsEvent, getAdminAnalytics } from "../controllers/analytics.controller.js";

const router = express.Router();

router.post("/event", createAnalyticsEvent);
router.get("/admin", protect, isAdmin, getAdminAnalytics);

export default router;
