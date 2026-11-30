import * as fs from "fs";
import * as path from "path";
import { Request } from "express";
const cloudinary = require("cloudinary").v2;

/**
 * Upload a file from a request to Cloudinary
 * @param req The Express request object containing the file
 * @param fieldName The name of the field in the form data (default: 'photo')
 * @param folder The folder in Cloudinary to upload to
 * @returns Promise with the Cloudinary upload result
 */
export const uploadFileFromRequest = async (
  req: Request,
  fieldName: string = "photo",
  folder: string = "supporters"
) => {
  if (!req.file) {
    throw new Error(`No file found in request with field name: ${fieldName}`);
  }

  // Ensure Cloudinary is configured
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  // Store the file path since req.file might be undefined after the async operation
  const filePath = req.file.path;

  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload(
      filePath,
      {
        folder: folder,
        resource_type: "auto",
      },
      (error: any, result: any) => {
        // Clean up the temporary file
        if (filePath && fs.existsSync(filePath)) {
          try {
            fs.unlinkSync(filePath);
          } catch (unlinkError) {
            console.error("Error deleting temporary file:", unlinkError);
          }
        }

        if (error) {
          console.error("Cloudinary upload failed:", error);
          reject(error);
        } else {
          resolve(result);
        }
      }
    );
  });
};
