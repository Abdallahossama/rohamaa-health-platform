import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { PATIENT_JWT_SECRET } from "../config/env";

const PATIENT_TOKEN_SECRET = PATIENT_JWT_SECRET;

export interface PatientTokenPayload {
  sub: string;
  phoneNumber: string;
  type: "patient";
}

export function generatePatientToken(
  patientId: string,
  phoneNumber: string
): string {
  return jwt.sign(
    { sub: patientId, phoneNumber, type: "patient" } as PatientTokenPayload,
    PATIENT_TOKEN_SECRET,
    { expiresIn: "1h" }
  );
}

export function verifyPatientToken(
  token: string
): PatientTokenPayload | null {
  try {
    const decoded = jwt.verify(token, PATIENT_TOKEN_SECRET) as PatientTokenPayload;
    if (decoded.type !== "patient") return null;
    return decoded;
  } catch {
    return null;
  }
}

const patientAuthMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    let token: string | undefined;

    const authHeader = req.headers["authorization"];
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }

    if (!token) {
      token = req.cookies?.patientAccessToken;
    }

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Unauthorized: No patient token provided",
      });
      return;
    }

    const decoded = verifyPatientToken(token);
    if (!decoded) {
      res.status(401).json({
        success: false,
        message: "Unauthorized: Invalid or expired patient token",
      });
      return;
    }

    (req as any).patientId = decoded.sub;
    (req as any).patientPhone = decoded.phoneNumber;
    next();
  } catch (error) {
    console.error("Patient auth middleware error:", error);
    res.status(401).json({
      success: false,
      message: "Unauthorized: Patient authentication failed",
    });
  }
};

export default patientAuthMiddleware;
