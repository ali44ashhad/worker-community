import mongoose from "mongoose";

const { Schema } = mongoose;

const analyticsEventSchema = new Schema(
  {
    eventType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true,
    },
    platform: {
      type: String,
      enum: ["web", "android", "ios"],
      default: "web",
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    anonymousId: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
      index: true,
    },
    sessionId: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
      index: true,
    },
    entityType: {
      type: String,
      enum: ["provider", "local_business", "vendor", "home_help", "doctor", "service", "event", ""],
      default: "",
      index: true,
    },
    entityId: {
      type: Schema.Types.ObjectId,
      default: null,
      index: true,
    },
    communityCommunName: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 40,
      default: "",
      index: true,
    },
    route: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    source: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },
    appVersion: {
      type: String,
      trim: true,
      maxlength: 40,
      default: "",
    },
  },
  { timestamps: true }
);

analyticsEventSchema.index({ eventType: 1, createdAt: -1 });
analyticsEventSchema.index({ platform: 1, createdAt: -1 });
analyticsEventSchema.index({ communityCommunName: 1, createdAt: -1 });

export default mongoose.model("AnalyticsEvent", analyticsEventSchema);
