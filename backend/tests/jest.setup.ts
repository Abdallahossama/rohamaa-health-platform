// Provides the environment variables that security-sensitive modules require at
// import time (config/env, crypto) or call time (attendanceToken), so unit tests
// can run without a real .env or database. Values are test-only.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret";
process.env.REFRESH_TOKEN_SECRET =
  process.env.REFRESH_TOKEN_SECRET || "test-refresh-secret";
process.env.PATIENT_JWT_SECRET =
  process.env.PATIENT_JWT_SECRET || "test-patient-secret";
// AES-256-GCM key: exactly 32 bytes, base64-encoded.
process.env.ENCRYPTION_KEY =
  process.env.ENCRYPTION_KEY || Buffer.alloc(32, 7).toString("base64");
// HMAC key for attendance day tokens.
process.env.HMAC_KEY = process.env.HMAC_KEY || Buffer.alloc(32, 3).toString("base64");
