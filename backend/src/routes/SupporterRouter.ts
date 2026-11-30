import express from "express";
import multer from "multer";
import Supporters from "../models/SupportersModel";
import {
  uploadToCloudinary,
  deleteFromCloudinary,
} from "../utils/uploadToCloudinary";

const UploadRouter = express.Router();

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

// CREATE supporter with image upload
UploadRouter.post(
  "/",
  upload.single("image"),
  async (req: express.Request, res: express.Response): Promise<void> => {
    try {
      const { name } = req.body;

      if (!req.file || !name) {
        res.status(400).json({ error: "Image and name are required" });
        return;
      }
      // Upload to Cloudinary
      const uploadResult = await uploadToCloudinary(
        req.file.buffer,
        "supporters"
      );

      const supporter = new Supporters({
        name,
        imageUrl: uploadResult.secure_url,
        cloudinaryPublicId: uploadResult.public_id,
      });
      await supporter.save();
      res.status(201).json({
        id: supporter._id,
        name: supporter.name,
        imageUrl: supporter.imageUrl,
        imageBase64: uploadResult.secure_url, // Cloudinary URL can be used directly
      });
    } catch (err: any) {
      console.error("Error creating supporter:", err);
      res.status(400).json({ error: err.message });
    }
  }
);

// READ ALL supporters
UploadRouter.get(
  "/",
  async (req: express.Request, res: express.Response): Promise<void> => {
    try {
      const supporters = await Supporters.find();
      const supportersWithImage = supporters.map((s: any) => ({
        id: s._id,
        name: s.name,
        imageUrl: s.imageUrl,
        imageBase64: s.imageUrl, // Cloudinary URL can be used directly
      }));
      res.json(supportersWithImage);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

// READ ONE supporter
UploadRouter.get(
  "/:id",
  async (req: express.Request, res: express.Response): Promise<void> => {
    try {
      const supporter = await Supporters.findById(req.params.id);
      if (!supporter) {
        res.status(404).json({ error: "Not found" });
        return;
      }

      res.json({
        id: supporter._id,
        name: supporter.name,
        imageUrl: supporter.imageUrl,
        imageBase64: supporter.imageUrl, // Cloudinary URL can be used directly
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

// UPDATE supporter
UploadRouter.put(
  "/:id",
  upload.single("image"),
  async (req: express.Request, res: express.Response): Promise<void> => {
    try {
      const { name } = req.body;
      const oldSupporter:any = await Supporters.findById(req.params.id);
      if (!oldSupporter) {
        res.status(404).json({ error: "Not found" });
        return;
      }

      let updateData: any = { name };

      // If new image is uploaded
      if (req.file) {
        // Delete old image from Cloudinary
        if (oldSupporter.cloudinaryPublicId) {
          await deleteFromCloudinary(oldSupporter.cloudinaryPublicId);
        }

        // Upload new image to Cloudinary
        const uploadResult = await uploadToCloudinary(
          req.file.buffer,
          "supporters"
        );

        updateData.imageUrl = uploadResult.secure_url;
        updateData.cloudinaryPublicId = uploadResult.public_id;
      }

      const supporter = await Supporters.findByIdAndUpdate(
        req.params.id,
        updateData,
        { new: true }
      );

      res.json({
        id: supporter!._id,
        name: supporter!.name,
        imageUrl: supporter!.imageUrl,
      });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }
);

// DELETE supporter
UploadRouter.delete(
  "/:id",
  async (req: express.Request, res: express.Response): Promise<void> => {
    try {
      const supporter: any = await Supporters.findById(req.params.id);
      if (!supporter) {
        res.status(404).json({ error: "Not found" });
        return;
      }

      // Delete from Cloudinary
      if (supporter.cloudinaryPublicId) {
        await deleteFromCloudinary(supporter.cloudinaryPublicId);
      }

      await Supporters.findByIdAndDelete(req.params.id);
      res.json({ message: "Supporter deleted" });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

// Fetch multiple supporters by IDs
UploadRouter.post(
  "/by-ids",
  async (req: express.Request, res: express.Response): Promise<void> => {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        res.status(400).json({ error: "ids array is required" });
        return;
      }

      const supporters = await Supporters.find({ _id: { $in: ids } });
      const supportersWithImage = supporters.map((s: any) => ({
        id: s._id,
        name: s.name,
        imageUrl: s.imageUrl,
        imageBase64: s.imageUrl, // Cloudinary URL can be used directly
      }));
      res.json(supportersWithImage);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }
);

export default UploadRouter;
