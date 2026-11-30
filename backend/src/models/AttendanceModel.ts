import { Document, Schema, model } from "mongoose";

interface IAttendance extends Document {
  campaignId: Schema.Types.ObjectId;
  volunteerId: Schema.Types.ObjectId | null;
  type: "rohamaa" | "health";
  dayNumber: number;
  sessionDate: Date;
  checkIn: Date;
  checkOut: Date | null;
  status: "present" | "absent" | "late";
  notes?: string;
  volunteerInfo?: {
    name: string;
    email: string;
    signatureCheckIn?: string;
    signatureCheckOut?: string;
  };
}

const attendanceSchema = new Schema<IAttendance>(
  {
    campaignId: {
      type: Schema.Types.ObjectId,
      ref: "MedicalCampaign",
      required: [true, "Campaign ID is required"],
    },
    volunteerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    type: {
      type: String,
      enum: ["rohamaa", "health"],
      required: [true, "Volunteer type is required"],
    },
    dayNumber: {
      type: Number,
      required: [true, "Day number is required"],
      min: 1,
    },
    sessionDate: {
      type: Date,
      required: [true, "Session date is required"],
    },
    checkIn: {
      type: Date,
      required: [true, "Check-in time is required"],
    },
    checkOut: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ["present", "absent", "late"],
      default: "present",
    },
    notes: {
      type: String,
      trim: true,
    },
    volunteerInfo: {
      name: { type: String },
      email: { type: String },
      signatureCheckIn: { type: String },
      signatureCheckOut: { type: String },
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better query performance
attendanceSchema.index({ campaignId: 1, dayNumber: 1 });
attendanceSchema.index({ campaignId: 1, dayNumber: 1, "volunteerInfo.email": 1 }, { unique: true, sparse: true });
attendanceSchema.index({ campaignId: 1, volunteerId: 1 });
attendanceSchema.index({ type: 1 });
attendanceSchema.index({ checkIn: 1 });
attendanceSchema.index({ sessionDate: 1 });

export default model<IAttendance>("Attendance", attendanceSchema);
