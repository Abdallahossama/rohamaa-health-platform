import { Document, Schema, model } from "mongoose";
import QRCode from "qrcode";

export interface IMedicalCampaign extends Document {
  campaignName: string;
  campaignRepetitionCount: number; // Add repetition count
  date: String;
  executionLocation: string;
  region: string;
  city: string;
  status: "لم تبدأ" | "قيد التنفيذ" | "تمت" | "ملغي";
  expectedPatients?: number;
  Supporters?: Schema.Types.ObjectId[];
  initiativeLeaders: Schema.Types.ObjectId[]; // Array of CampaignTeamMember IDs
  teamLeader: Schema.Types.ObjectId[]; // Array of CampaignTeamMember IDs
  Moderators: Schema.Types.ObjectId[]; // Array of CampaignTeamMember IDs
  startReport?: Schema.Types.ObjectId;
  endReport?: Schema.Types.ObjectId;
  qrCode?: string; // Add qrCode field
  // Soft delete fields
  isDeleted?: boolean;
  deletedAt?: Date | null;
  deletedBy?: Schema.Types.ObjectId;
  scheduledForDeletion?: Date | null;
  generateQRCodeURL(): Promise<string>;
}

const medicalCampaignSchema = new Schema<IMedicalCampaign>(
  {
    campaignName: {
      type: String,
      required: [true, "Campaign name is required"],
      trim: true,
    },
    campaignRepetitionCount: {
      type: Number,
      default: 1,
      min: 1,
    },

    date: {
      type: String,
      required: [true, "Start date is required"],
    },

    city: {
      type: String,
      required: [true, "City is required"],
      trim: true,
    },
    region: {
      type: String,
      required: [true, "Region is required"],
      trim: true,
    },
    executionLocation: {
      type: String,
      required: [true, "Execution location is required"],
      trim: true,
    },
    teamLeader: [
      {
        type: Schema.Types.ObjectId,
        ref: "CampaignTeamMember",
      },
    ],
    Moderators: [
      {
        type: Schema.Types.ObjectId,
        ref: "CampaignTeamMember",
      },
    ],
    Supporters: [
      {
        type: Schema.Types.ObjectId,
        ref: "Supporter",
      },
    ],
    initiativeLeaders: [
      {
        type: Schema.Types.ObjectId,
        ref: "CampaignTeamMember",
      },
    ],
    startReport: {
      type: Schema.Types.ObjectId,
      ref: "StartReport",
    },
    endReport: {
      type: Schema.Types.ObjectId,
      ref: "EndReport",
    },
    status: {
      type: String,
      enum: ["لم تبدأ", "قيد التنفيذ", "تمت", "ملغي"],
      default: "لم تبدأ",
    },
    expectedPatients: {
      type: Number,
      required: false,
      min: 0,
    },
    qrCode: {
      type: String,
      required: false,
    },
    // Soft delete fields
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
      index: true,
    },
    deletedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    scheduledForDeletion: {
      type: Date,
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Add method to generate QR code with campaign ID parameter
medicalCampaignSchema.methods.generateQRCodeURL =
  async function (): Promise<string> {
    // console.log(`${process.env.FRONTEND_URL}/register?campaignId=${this._id}`);

    const registrationUrl = `${process.env.FRONTEND_URL}/register?campaignId=${this._id}`;
    // console.log(`Generating QR code for URL: ${registrationUrl}`);

    return await QRCode.toDataURL(registrationUrl);
  };

// Indexes for better query performance
medicalCampaignSchema.index({ campaignName: "text" });
medicalCampaignSchema.index({ date: 1 });
medicalCampaignSchema.index({ city: 1, region: 1 });

// Add virtual populate for reports
medicalCampaignSchema.virtual("startReportDetails", {
  ref: "StartReport",
  localField: "startReport",
  foreignField: "_id",
  justOne: true,
});

medicalCampaignSchema.virtual("endReportDetails", {
  ref: "EndReport",
  localField: "endReport",
  foreignField: "_id",
  justOne: true,
});

export default model<IMedicalCampaign>(
  "MedicalCampaign",
  medicalCampaignSchema
);
