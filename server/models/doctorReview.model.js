import mongoose from "mongoose";

const { Schema } = mongoose;

const doctorReviewSchema = new Schema(
  {
    doctor: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
      index: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    communityCommunName: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 40,
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    comment: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: "",
    },
  },
  { timestamps: true }
);

doctorReviewSchema.pre("validate", function (next) {
  if (!this.comment && (this.rating == null || this.rating < 1)) {
    this.invalidate("comment", "A rating or review comment is required.");
  }
  next();
});

doctorReviewSchema.index({ doctor: 1, user: 1 }, { unique: true });
doctorReviewSchema.index({ doctor: 1, createdAt: -1 });

export default mongoose.model("DoctorReview", doctorReviewSchema);
