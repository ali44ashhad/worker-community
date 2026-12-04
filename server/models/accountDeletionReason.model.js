import mongoose from "mongoose";

const { Schema } = mongoose;

/**
 * Account deletion log shown to admins (Admin Panel > Deletion Reasons).
 * Stores only the minimum needed: the mobile number, why the account was
 * deleted, place/region, role, community and platform. No name, email or
 * password is retained. Admins can purge individual records.
 */
const accountDeletionReasonSchema = new Schema(
  {
    reasonCategory: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    reasonDetail: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500,
    },
    phoneNumber: {
      type: String,
      trim: true,
      default: "",
    },
    place: {
      type: String,
      trim: true,
      default: "",
    },
    region: {
      type: String,
      trim: true,
      default: "",
    },
    role: {
      type: String,
      enum: ["customer", "provider"],
      default: "customer",
    },
    communityName: {
      type: String,
      trim: true,
      default: "",
    },
    platform: {
      type: String,
      enum: ["mobile", "web", "unknown"],
      default: "unknown",
    },
    deletedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

accountDeletionReasonSchema.index({ deletedAt: -1 });
accountDeletionReasonSchema.index({ reasonCategory: 1 });

const AccountDeletionReason = mongoose.model(
  "AccountDeletionReason",
  accountDeletionReasonSchema
);

export default AccountDeletionReason;
