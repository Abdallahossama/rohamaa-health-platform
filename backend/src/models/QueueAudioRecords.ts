import { model, Schema } from "mongoose";
export interface IQueueAudioRecords extends Document {
  waitingNumber: number;
  audioUrl: string;
  createdAt: Date;
}
const queueAudioRecordsSchema = new Schema<IQueueAudioRecords>({
  waitingNumber: { required: true, type: Number, unique: true, index: true },
  audioUrl: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const QueueAudioRecordsModel = model(
  "QueueAudioRecords",
  queueAudioRecordsSchema
);
export default QueueAudioRecordsModel;
