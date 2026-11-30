// models/QueueEntry.ts
import { Schema, model , Document, ObjectId} from "mongoose";
export interface IQueueEntry extends Document {
  campaignId: ObjectId;
  patientId: ObjectId;
  patientName: string;
  waitingNumber: number;
  audioUrl: string;
  status: string;
  doctorId: string;
  calledAt: Date;
  completedAt: Date;
}
const queueEntrySchema = new Schema<IQueueEntry>(
  {
    campaignId: {
      type: Schema.Types.ObjectId,
      ref: "MedicalCampaign",
      required: true,
    },
    patientId: {
      type: String,
      required: true,
    },
    patientName: {
      type: String,
      required: true,
    },
    waitingNumber: {
      type: Number,
      required: true,
    },
    audioUrl: {
      type: String,
    },
    status: {
      type: String,
      enum: [
        "waiting",
        "called",
        "in-progress",
        "on-hold",
        "done",
        "skipped",
        "completed",
      ],
      default: "waiting",
    },
    doctorId: {
      type: String,
      default: null,
    },
    calledAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

export default model("QueueEntry", queueEntrySchema);
