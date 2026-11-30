import mongoose, { Schema, Document } from "mongoose";
import { encrypt } from "../utils/crypto";

export interface IPatient extends Document {
  fullName: string;
  idType: string;
  idNumber: string; // Encrypted national ID
  phoneNumber: string;
  birthDate: string;
  region: string;
  gender: string;
  city: string;
  nationality: string;
  district: string;
  maritalStatus: string;
}

const patientSchema = new Schema<IPatient>({
  fullName: {
    type: String,
    required: [true, "الاسم الكامل مطلوب"],
    trim: true,
  },
  idType: {
    type: String,
    required: [true, "نوع الهوية مطلوب"],
    enum: [
      "مواطن",
      "مقيم",
      "زائر",
      "غير ذلك",
      "شهادة ميلاد أو تبليغ الولادة",
      "مستفيد دولي",
    ],
  },
  idNumber: {
    type: String,
    required: [true, "رقم الهوية مطلوب"],
    unique: true, // Will store encrypted value
  },
  phoneNumber: {
    type: String,
    required: [true, "رقم الهاتف مطلوب"],
    unique: true,
  },
  birthDate: {
    type: String,
    required: [true, "تاريخ الميلاد مطلوب"],
  },
  region: {
    type: String,
    required: [true, "المحافظة مطلوبة"],
    trim: true,
  },
  city: {
    required: true,
    type: String,
  },
  nationality: {
    required: true,
    type: String,
  },
  district: {
    required: true,
    type: String,
  },
  maritalStatus: {
    required: true,
    type: String,
  },
});

// Pre-save middleware to encrypt idNumber before saving
patientSchema.pre("save", function (next) {
  if (this.isModified("idNumber")) {
    // Encrypt only if idNumber is new or changed
    this.idNumber = encrypt(this.idNumber);
  }
  next();
});

// Best practice: Never store plain national IDs. Only use decrypt() if absolutely necessary and restrict access.

export default mongoose.model<IPatient>("patientModel", patientSchema);
