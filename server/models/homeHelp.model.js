import mongoose from "mongoose";

const { Schema } = mongoose;

const documentSchema = new Schema(
  {
    name: { type: String, trim: true, maxlength: 200, default: "" },
    url: { type: String, required: true, trim: true },
    publicId: { type: String, trim: true, default: "" },
    mimeType: { type: String, trim: true, maxlength: 120, default: "" },
    size: { type: Number, min: 0, default: 0 },
  },
  { _id: true }
);

const homeHelpSchema = new Schema(
  {
    communityCommunName: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
      maxlength: 40,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 120,
      default: "",
    },
    profileImageUrl: { type: String, trim: true, default: "" },
    profileImagePublicId: { type: String, trim: true, default: "" },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 20000,
      default: "",
    },
    experienceYears: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    languages: {
      type: [String],
      default: [],
    },
    addressOrArea: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    documents: {
      type: [documentSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ["active", "inactive", "pending", "rejected"],
      default: "active",
      index: true,
    },
    availabilityStatus: {
      type: String,
      enum: ["available", "not_available", "pending_confirmation", "expired"],
      default: "pending_confirmation",
      index: true,
    },
    availabilityMonth: {
      type: String,
      trim: true,
      maxlength: 7,
      default: "",
    },
    availabilityFrom: { type: Date, default: null },
    availabilityUntil: { type: Date, default: null },
    availabilityLastUpdatedAt: { type: Date, default: null },
    availabilityMarkedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    policeVerificationStatus: {
      type: String,
      enum: ["pending", "submitted", "verified", "rejected"],
      default: "pending",
      index: true,
    },
    policeVerificationDocument: {
      name: { type: String, trim: true, maxlength: 200, default: "" },
      url: { type: String, trim: true, default: "" },
      publicId: { type: String, trim: true, default: "" },
      mimeType: { type: String, trim: true, maxlength: 120, default: "" },
      size: { type: Number, min: 0, default: 0 },
    },
    policeVerifiedAt: { type: Date, default: null },
    policeVerifiedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    averageRating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    totalReviews: {
      type: Number,
      min: 0,
      default: 0,
    },
    profileViews: {
      type: Number,
      min: 0,
      default: 0,
    },
    contactClicks: {
      type: Number,
      min: 0,
      default: 0,
    },
    callClicks: {
      type: Number,
      min: 0,
      default: 0,
    },
    emailClicks: {
      type: Number,
      min: 0,
      default: 0,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

homeHelpSchema.index({ communityCommunName: 1, status: 1, category: 1, createdAt: -1 });
homeHelpSchema.index({ communityCommunName: 1, name: "text", description: "text", addressOrArea: "text" });

export default mongoose.model("HomeHelp", homeHelpSchema);
