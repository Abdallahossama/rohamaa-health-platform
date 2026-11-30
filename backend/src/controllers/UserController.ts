import { Request, Response } from "express";
import UserService from "../services/UserService";
class UserController {
  async createUser(req: Request, res: Response) {
    const { personId, name, email, password, role, status, dateAdded } =
      req.body;
    if (!personId || !name || !email || !password || !role || !dateAdded) {
      return res.status(400).json({ message: "All fields are required" });
    }
    try {
      const user = await UserService.createUser({
        personId,
        name,
        email,
        password,
        role,
        status,
        dateAdded,
      });
      return res.status(201).json("User created successfully");
    } catch (error: any) {
      if (error.message === "DUPLICATE_USER") {
        return res.status(409).json({ message: "البريد الإلكتروني أو رقم الهوية مستخدم بالفعل" });
      }
      console.error("Error creating user:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  async getAllUsers(req: Request, res: Response) {
    try {
      const users = await UserService.getAllUsers();
      return res.status(200).json(users);
    } catch (error) {
      return res.status(500).json({ message: "Internal server error" });
    }
  }
  async getUserById(req: Request, res: Response) {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ message: "User ID is required" });
    }
    try {
      const user = await UserService.getUserById(id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      return res.status(200).json(user);
    } catch (error) {
      return res.status(500).json({ message: "Internal server error" });
    }
  }
  async updateUser(req: Request, res: Response) {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ message: "User ID is required" });
    }
    try {
      const user = await UserService.getUserById(id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      const updatedUser = await UserService.updateUser(id, req.body);
      return res.status(200).json(updatedUser);
    } catch (error) {
      return res.status(500).json({ message: "Internal server error" });
    }
  }
  async deleteUser(req: Request, res: Response) {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ message: "User ID is required" });
    }
    try {
      const user = await UserService.getUserById(id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      await UserService.deleteUser(id);
      return res.status(204).json({ message: "User deleted successfully" });
    } catch (error) {
      return res.status(500).json({ message: "Internal server error" });
    }
  }
  async getUserProfile(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.sub;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "User ID not found in token",
        });
      }

      const user = await UserService.getUserById(userId);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        });
      }

      // Return user data without sensitive information
      return res.status(200).json({
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
      });
    } catch (error) {
      console.error("Error fetching user profile:", error);
      return res.status(500).json({
        success: false,
        message: "Internal server error",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
export default new UserController();
