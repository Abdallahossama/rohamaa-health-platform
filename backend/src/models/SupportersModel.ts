import mongoose, { Schema, Document } from "mongoose";

export interface ISupporters extends Document {
  name: string;
  imageUrl: string;
  cloudinaryPublicId?: string;
  image?: {
    imageUrl: string;
    cloudinaryPublicId: string;
  };
}

const SupportersSchema: Schema = new Schema({
  name: { type: String, required: true },
  imageUrl: { type: String, required: true },
  cloudinaryPublicId: { type: String },
  image: {
    imageUrl: { type: String },
    cloudinaryPublicId: { type: String },
  },
});

export default mongoose.model<ISupporters>("Supporters", SupportersSchema);
