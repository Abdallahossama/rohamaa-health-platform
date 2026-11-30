// models/PatientCampaign.ts
import { Schema, model, Document, Types } from "mongoose";

export interface IHealthData {
  conditions: (
    | "pressure"
    | "diabetes"
    | "obesity"
    | "anemia"
    | "asthma"
    | "other"
    | "none"
  )[];
  noneComment?: string; // new optional comment for "none" condition
  healthClassification?: boolean;
  isFasting?: boolean;
  hasEatenRecently?: boolean;
  measurements?: {
    height?: number;
    weight?: number;
    waistCircumference?: number;
    bmi?: number;
  };
  vitals?: {
    temperature?: number;
    heartRate?: number;
    bloodSugar?: number;
    bloodPressure?: string;
    oxygenSaturation?: number;
  };
  evaluation?: string;
  recommendations?: string;
}

export interface IPatientCampaign extends Document {
  patientId: Types.ObjectId;
  campaignId: Types.ObjectId;
  deliveredStatus: boolean;
  visitDate?: Date;
  patientNotes?: string;
  campaignNotes?: string;
  status: "waiting" | "called" | "in-progress" | "done";
  healthData?: IHealthData;
}

const patientCampaignSchema = new Schema<IPatientCampaign>({
  patientId: {
    type: Schema.Types.ObjectId,
    ref: "patientModel",
    required: true,
  },
  campaignId: {
    type: Schema.Types.ObjectId,
    ref: "MedicalCampaign",
    required: true,
  },
  deliveredStatus: {
    type: Boolean,
    required: true,
    default: false,
  },
  visitDate: { type: Date, default: Date.now },
  patientNotes: { type: String },
  campaignNotes: { type: String },
  status: {
    type: String,
    enum: ["waiting", "called", "in-progress", "done"],
    default: "done",
  },
  healthData: {
    conditions: [
      {
        type: String,
        enum: [
          "pressure",
          "diabetes",
          "obesity",
          "anemia",
          "asthma",
          "other",
          "none",
        ],
      },
    ],
    noneComment: { type: String, default: "" }, // optional field for "none" condition
    healthClassification: { type: Boolean },
    isFasting: { type: Boolean },
    hasEatenRecently: { type: Boolean },
    measurements: {
      height: { type: Number },
      weight: { type: Number },
      waistCircumference: { type: Number },
      bmi: { type: Number },
    },
    vitals: {
      temperature: { type: Number },
      heartRate: { type: Number },
      bloodSugar: { type: Number },
      bloodPressure: { type: String },
      oxygenSaturation: { type: Number },
    },
    evaluation: { type: String },
    recommendations: { type: String },
  },
});

export default model<IPatientCampaign>(
  "PatientCampaign",
  patientCampaignSchema
);
