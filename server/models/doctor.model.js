import mongoose from "mongoose";

const { Schema } = mongoose;

const doctorSchema = new Schema(
  {
    communityCommunName: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
      maxlength: 40,
    },
    doctorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    specialization: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      index: true,
    },
    contactNumber: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },
    otherContactDetails: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    address: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    hospitalName: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    hospitalAddress: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    clinicName: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    clinicAddress: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    designation: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    homeVisit: {
      type: Boolean,
      default: false,
    },
    homeVisitMark: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    accolades: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    additionalInformation: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: "",
    },
    practicing: {
      type: Boolean,
      default: true,
    },
    photoUrl: {
      type: String,
      trim: true,
      default: "",
    },
    photoPublicId: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["active", "inactive", "pending", "rejected"],
      default: "active",
      index: true,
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

doctorSchema.index({ communityCommunName: 1, status: 1, specialization: 1, createdAt: -1 });
doctorSchema.index({ communityCommunName: 1, doctorName: "text", specialization: "text", hospitalName: "text", clinicName: "text" });

export default mongoose.model("Doctor", doctorSchema);
