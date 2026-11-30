// Add this utility to check for admin users during application startup
import UserModel from "../models/UsersModel";

/**
 * Checks if an admin user exists and logs the result
 * This is a lightweight check without creating any users
 */
export const checkForAdminUsers = async (): Promise<boolean> => {
  try {
    const adminCount = await UserModel.countDocuments({ role: "admin" });

    if (adminCount > 0) {
      return true;
    } else {
      console.warn("⚠ No admin users found in the system");
      console.warn("Run npm run seed:admin to create an admin user");
      return false;
    }
  } catch (error) {
    console.error("Error checking for admin users:", error);
    return false;
  }
};
