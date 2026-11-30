import { Schema, model, Document } from "mongoose";

interface IUser extends Document {
  personId: string;
  name: string;
  email: string;
  password: string;
  role: "admin" | "doctor" | "receptionist" | "attendance_viewer";
  status: "active" | "inactive";
  dateAdded: string;
}

const userSchema = new Schema<IUser>(
  {
    personId: {
      type: String,
      required: [true, "Person ID is required"],
      unique: true,
      index: true,
      trim: true,
    },
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
    },
    role: {
      type: String,
      enum: ["admin", "doctor", "receptionist", "attendance_viewer"],
      required: [true, "Role is required"],
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
    },
    dateAdded: {
      type: String,
      required: [true, "Date added is required"],
    },
  },
  {
    timestamps: true,
    id: false,
    toJSON: {
      virtuals: false,
      transform: function (doc, ret) {
        delete ret.id;
        return ret;
      },
    },
  }
);

// Ensure correct indexes
userSchema.index({ email: 1 }, { unique: true });

const UserModel = model<IUser>("User", userSchema);

// Create indexes explicitly
UserModel.syncIndexes().catch(console.error);

export default UserModel;
