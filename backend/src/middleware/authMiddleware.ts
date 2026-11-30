import { Request, Response, NextFunction } from "express";
import AuthService from "../services/AuthService";

const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // Get token from Authorization header
    const authHeader = req.headers["authorization"];
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Unauthorized: No token provided",
      });
      return;
    }

    const token = authHeader.split(" ")[1];

    // Verify token
    const decodedToken = await AuthService.verifyAccessToken(token);
    if (!decodedToken) {
      res.status(401).json({
        success: false,
        message: "Unauthorized: Invalid or expired token",
      });
      return;
    }

    // Attach user info to request object
    (req as any).user = decodedToken;

    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    res.status(401).json({
      success: false,
      message: "Unauthorized: Authentication failed",
    });
    return;
  }
};

export default authMiddleware;
