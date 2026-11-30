import mongoose from "mongoose";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import path from "path";
import UserModel from "../models/UsersModel";

// Configure dotenv to find the .env file in the backend folder (where it actually exists)
const envPath = path.resolve(__dirname, "../../.env");
dotenv.config({ path: envPath });

// Access process.env after dotenv.config() has loaded the values
const NODE_ENV = process.env.NODE_ENV;
const MONGO_URI = process.env.MONGO_URI;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const ADMIN_PERSON_ID = process.env.ADMIN_PERSON_ID;
const ADMIN_NAME = process.env.ADMIN_NAME;

const SALT_ROUNDS = 10;

const seedAdmin = async () => {
  // 1. Validate environment variables
  if (
    !MONGO_URI ||
    !ADMIN_EMAIL ||
    !ADMIN_PASSWORD ||
    !ADMIN_PERSON_ID ||
    !ADMIN_NAME
  ) {
    console.error(
      "Error: Missing required environment variables for admin seeding."
    );
    process.exit(1);
  }

  try {
    // 2. Connect to MongoDB
    if (NODE_ENV === "production") {
      await mongoose.connect(MONGO_URI);
    } else {
      await mongoose.connect("mongodb://localhost:27017/Rohamaa");
    }

    // 3. Hash the admin password
    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, SALT_ROUNDS);

    // 4. Use findOneAndUpdate with upsert to create or update the admin user
    // This is an atomic operation that handles both cases cleanly.
    const adminData = {
      personId: ADMIN_PERSON_ID,
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password: hashedPassword,
      role: "admin",
      status: "active",
      dateAdded: new Date().toISOString(),
    };

    const result = await UserModel.findOneAndUpdate(
      { email: ADMIN_EMAIL }, // Find user by email
      { $set: adminData }, // Set the data (updates if found, used for insert if not)
      {
        new: true, // Return the new or updated document
        upsert: true, // Create the document if it doesn't exist
        runValidators: true, // Ensure schema validation runs
      }
    );

    if (!result) {
      throw new Error("Admin user seeding failed for an unknown reason.");
    }

    // A seed script is a CLI tool, so console output here is the intended UX.
    console.log(`Admin user '${result.email}' seeded successfully.`);
  } catch (error) {
    console.error("❌ Error during admin seeding:", error);
    process.exit(1);
  } finally {
    // 5. Disconnect from MongoDB
    await mongoose.disconnect();
  }
};

// Run the seed function
seedAdmin();
