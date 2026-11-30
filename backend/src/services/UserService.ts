import UserModel from "../models/UsersModel";
import bcrypt from "bcrypt";

interface IUser {
  personId: string;
  name: string;
  email: string;
  password: string;
  role: "admin" | "doctor" | "receptionist";
  status: "active" | "inactive";
  dateAdded: string;
}

class UserService {
  private readonly SALT_ROUNDS = 10;

  async createUser(data: IUser) {
    // Check for existing user by email or personId
    const existingUser = await UserModel.findOne({
      $or: [{ email: data.email }, { personId: data.personId }],
    });
    if (existingUser) {
      throw new Error("DUPLICATE_USER");
    }
    // Hash password before saving
    const hashedPassword = await bcrypt.hash(data.password, this.SALT_ROUNDS);
    const user = new UserModel({
      ...data,
      password: hashedPassword,
    });
    await user.save();
    return user;
  }

  async getAllUsers() {
    return await UserModel.find();
  }

  async getUserById(id: string) {
    return await UserModel.findById(id);
  }

  async updateUser(id: string, data: Partial<IUser>) {
    // If password is being updated, hash it
    if (data.password) {
      data.password = await bcrypt.hash(data.password, this.SALT_ROUNDS);
    }
    return await UserModel.findByIdAndUpdate(id, data, { new: true });
  }

  async deleteUser(id: string) {
    return await UserModel.findByIdAndDelete(id);
  }
}

export default new UserService();
