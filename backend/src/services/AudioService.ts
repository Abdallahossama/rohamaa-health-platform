import QueueAudioRecordsModel from "../models/QueueAudioRecords";
import { v2 as cloudinary } from "cloudinary";
import textToSpeech from "@google-cloud/text-to-speech";
import { promises as fs } from "fs";
import path from "path";
import os from "os";

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Initialize Google TTS client.
// The client will automatically use the GOOGLE_APPLICATION_CREDENTIALS environment
// variable to find the credentials file, which works for both local dev and production.
const ttsClient = new textToSpeech.TextToSpeechClient();

class AudioService {
  /**
   * Get or create audio announcement for a waiting number
   */
  async getAudioForWaitingNumber(waitingNumber: number): Promise<string> {
    try {
      // Check if we already have this number in our database
      const existingRecord = await QueueAudioRecordsModel.findOne({
        waitingNumber,
      });

      if (existingRecord) {
        return existingRecord.audioUrl;
      }

      // No existing record, generate new audio
      const audioUrl = await this.generateAndUploadAudio(waitingNumber);

      // Save the new record
      await QueueAudioRecordsModel.create({
        waitingNumber,
        audioUrl,
      });

      return audioUrl;
    } catch (error) {
      console.error("Error in getAudioForWaitingNumber:", error);
      throw new Error("Failed to get audio for waiting number");
    }
  }

  /**
   * Generate text-to-speech audio and upload to Cloudinary
   */
  private async generateAndUploadAudio(waitingNumber: number): Promise<string> {
    // Create a temporary file path
    const tempFilePath = path.join(
      os.tmpdir(),
      `waiting-number-${waitingNumber}.mp3`
    );

    try {
      // Call Google TTS API
      const [response] = await ttsClient.synthesizeSpeech({
        input: {
          text: `رَقْمُ ${waitingNumber} يُرْجى التَّوَجُّهُ لِلْفَحْصِ الطبي`,
        },
        voice: {
          languageCode: "ar-XA",
          ssmlGender: "MALE",
          name: "ar-XA-Chirp3-HD-Algenib", // Algenib voice
        },
        audioConfig: {
          audioEncoding: "MP3",
        },
      });

      // Write the audio content to a temporary file
      await fs.writeFile(tempFilePath, response.audioContent as Buffer);

      // Upload to Cloudinary
      const uploadResult = await cloudinary.uploader.upload(tempFilePath, {
        resource_type: "auto",
        folder: "queue-announcements",
        public_id: `waiting-number-${waitingNumber}`,
      });

      // Return the secure URL
      return uploadResult.secure_url;
    } catch (error) {
      console.error("Error generating or uploading audio:", error);
      throw new Error("Failed to generate audio announcement");
    } finally {
      // Clean up the temporary file
      try {
        await fs.unlink(tempFilePath);
      } catch (error) {
        console.error("Error deleting temporary file:", error);
      }
    }
  }
}

export default new AudioService();
