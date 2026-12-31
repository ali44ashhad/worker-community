import multer from "multer";

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024, files: 11 },
}).fields([
  { name: "profileImage", maxCount: 1 },
  { name: "documents", maxCount: 10 },
  { name: "policeVerificationDocument", maxCount: 1 },
]);

export const homeHelpUpload = (req, res, next) => {
  const contentType = req.headers["content-type"] || "";
  if (!contentType.includes("multipart/form-data")) {
    req.files = { profileImage: [], documents: [], policeVerificationDocument: [] };
    return next();
  }

  upload(req, res, (err) => {
    if (err) {
      if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
          success: false,
          message: "Upload too large. Please keep each file under 50MB.",
        });
      }
      if (err.code === "LIMIT_FILE_COUNT" || err.code === "LIMIT_UNEXPECTED_FILE") {
        return res.status(400).json({
          success: false,
          message: "Maximum one profile image and ten documents are allowed.",
        });
      }
      return res.status(400).json({ success: false, message: "Upload failed. Please retry." });
    }
    next();
  });
};
