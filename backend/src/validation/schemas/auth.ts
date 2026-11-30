import { z } from "zod";

/** Staff login: either `id` (person ID) or `email`, plus a password. */
export const loginSchema = z
  .object({
    id: z.string().trim().min(1).optional(),
    email: z.string().trim().min(1).optional(),
    password: z.string().min(1, "Password is required"),
  })
  .refine((v) => v.id || v.email, {
    message: "Email or ID is required",
    path: ["email"],
  });
