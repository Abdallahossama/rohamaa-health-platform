import express from "express";
import multer from "multer";
import { EndReport } from "../models/ReportModels";
import {
  uploadToCloudinary,
  deleteFromCloudinary,
} from "../utils/uploadToCloudinary";

const EndReportImageRouter = express.Router();

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB file size limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

// Upload images for end report
EndReportImageRouter.post(
  "/:reportId/images",
  upload.array("images", 2),
  async (req: express.Request, res: express.Response): Promise<void> => {
    try {
      const { reportId } = req.params;
      const files = req.files as Express.Multer.File[];

      if (!files || files.length === 0) {
        res.status(400).json({ error: "At least one image is required" });
        return;
      }

      // Find the report
      const report = await EndReport.findById(reportId);
      if (!report) {
        console.error("Report not found:", reportId);
        res.status(404).json({ error: "Report not found" });
        return;
      }

      // Delete old images from Cloudinary if they exist
      if (report.images && Array.isArray(report.images)) {
        for (const imageData of report.images) {
          if (
            imageData &&
            typeof imageData === "object" &&
            imageData.cloudinaryPublicId
          ) {
            try {
              await deleteFromCloudinary(imageData.cloudinaryPublicId);
            } catch (deleteError) {
              console.warn("Failed to delete old image:", deleteError);
            }
          }
        }
      }

      // Upload new images to Cloudinary
      const uploadPromises = files.map(async (file, index) => {
        return uploadToCloudinary(file.buffer, `end-reports/${reportId}`);
      });

      const uploadResults = await Promise.all(uploadPromises);

      // Save new image data
      const imageData = uploadResults.map((result) => ({
        imageUrl: result.secure_url,
        cloudinaryPublicId: result.public_id,
      }));

      report.images = imageData;
      await report.save();

      res.status(200).json({
        success: true,
        images: imageData,
        message: "Images uploaded successfully",
      });
    } catch (err: any) {
      console.error("Error in image upload:", err);
      res.status(500).json({ error: err.message || "Internal server error" });
    }
  }
);

// Get images for end report
EndReportImageRouter.get(
  "/:reportId/images",
  async (req: express.Request, res: express.Response): Promise<void> => {
    try {
      const { reportId } = req.params;
      const report = await EndReport.findById(reportId);

      if (!report) {
        res.status(404).json({ error: "Report not found" });
        return;
      }

      const imagesWithBase64 = (report.images || []).map((imageData: any) => ({
        imageUrl: imageData.imageUrl || imageData,
        imageBase64: imageData.imageUrl || imageData, // Cloudinary URL can be used directly
        cloudinaryPublicId: imageData.cloudinaryPublicId,
      }));

      res.json({
        success: true,
        images: imagesWithBase64,
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

export default EndReportImageRouter;
