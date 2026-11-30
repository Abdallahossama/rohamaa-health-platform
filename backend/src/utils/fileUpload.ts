import * as fs from "fs";
import * as path from "path";
const { uploadToCloudinary } = require("../config/cloudinary");

/**
 * Uploads a file to Cloudinary
 * @param file The file object from multer
 * @param folder The folder in Cloudinary to upload to
 * @returns The Cloudinary upload result
 */
export const uploadFile = async (
  file: Express.Multer.File,
  folder: string = "general"
) => {
  try {
    // If file is null or undefined, throw error
    if (!file) {
      throw new Error("No file provided");
    }

    // Upload file to Cloudinary
    const result = await uploadToCloudinary(file.path, folder);

    // Delete local file after upload
    fs.unlinkSync(file.path);

    return {
      url: result.secure_url,
      publicId: result.public_id,
    };
  } catch (error) {
    // If there's an error, try to delete the local file if it exists
    if (file && file.path && fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }
    throw error;
  }
};

/**
 * Deletes a file from Cloudinary
 * @param publicId The public ID of the file in Cloudinary
 * @returns The Cloudinary deletion result
 */
export const deleteFile = async (publicId: string) => {
  const cloudinary = require("cloudinary").v2;
  try {
    if (!publicId) return null;
    return await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error("Error deleting file from Cloudinary:", error);
    throw error;
  }
};
