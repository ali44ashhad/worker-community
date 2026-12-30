import mongoose from "mongoose";

const { Schema } = mongoose;

const homeHelpReviewSchema = new Schema(
  {
    homeHelp: {
      type: Schema.Types.ObjectId,
      ref: "HomeHelp",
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

homeHelpReviewSchema.pre("validate", function (next) {
  if (!this.comment && (this.rating == null || this.rating < 1)) {
    this.invalidate("comment", "A rating or review comment is required.");
  }
  next();
});

homeHelpReviewSchema.index({ homeHelp: 1, user: 1 }, { unique: true });
homeHelpReviewSchema.index({ homeHelp: 1, createdAt: -1 });

export default mongoose.model("HomeHelpReview", homeHelpReviewSchema);
