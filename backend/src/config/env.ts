import dotenv from "dotenv";
dotenv.config();

export const isProduction = process.env.NODE_ENV === "production";

/**
 * Reads a required environment variable, throwing a clear error at startup if it
 * is missing or blank. This "fail fast" behaviour prevents the server from
 * silently running with insecure defaults — e.g. signing JWTs with an empty
 * secret, which would let anyone forge tokens.
 */
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(
      `Missing required environment variable: ${name}. ` +
        `Set it in your .env file (see backend/.env.example).`
    );
  }
  return value;
}

// Secrets required in EVERY environment. The app must never sign or verify
// tokens with an empty/undefined secret.
export const JWT_SECRET = requireEnv("JWT_SECRET");
export const REFRESH_TOKEN_SECRET = requireEnv("REFRESH_TOKEN_SECRET");

// Patient-portal tokens may use a dedicated secret, otherwise they reuse the
// staff JWT secret. Either way it is never an empty string.
export const PATIENT_JWT_SECRET =
  process.env.PATIENT_JWT_SECRET || JWT_SECRET;

// The MongoDB connection string is required in production. In development we
// fall back to a local instance (see index.ts).
export const MONGO_URI = isProduction
  ? requireEnv("MONGO_URI")
  : process.env.MONGO_URI || "mongodb://localhost:27017/Rohamaa";
