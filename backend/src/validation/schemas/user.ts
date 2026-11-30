import { z } from "zod";

export const USER_ROLES = [
  "admin",
  "doctor",
  "receptionist",
  "attendance_viewer",
] as const;

const userFields = {
  personId: z.string().trim().min(1, "Person ID is required"),
  name: z.string().trim().min(1, "Name is required"),
  email: z.email("Invalid email").trim().toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(USER_ROLES),
  status: z.enum(["active", "inactive"]),
  dateAdded: z.string().trim().min(1, "Date added is required"),
};

export const createUserSchema = z.object({
  ...userFields,
  status: userFields.status.optional(),
});

/** Partial update; unknown keys are stripped so they can never reach Mongo. */
export const updateUserSchema = z
  .object(userFields)
  .partial()
  .refine((v) => Object.keys(v).length > 0, {
    message: "At least one field is required",
  });
