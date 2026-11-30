import { Router, Request, Response } from "express";
import AuthService from "../services/AuthService";
import { Types } from "mongoose";
import authMiddleware from "../middleware/authMiddleware";
import { validate, loginSchema } from "../validation";

const authRouter = Router();

// Login route
authRouter.post("/", validate(loginSchema), async (req: Request, res: Response) => {
  try {
    const { id, email, password } = req.body;

    if ((!id && !email) || !password) {
      res.status(400).json({
        success: false,
        message: "Email or ID and password are required",
      });
      return;
    }

    const authResult = await AuthService.login(email || id, password);

    // Handle inactive account error
    if (authResult && (authResult as any).error === "INACTIVE_ACCOUNT") {
      res.status(403).json({
        success: false,
        message: "Your account is inactive. Please contact an administrator.",
      });
      return;
    }

    if (!authResult) {
      res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
      return;
    }

    const { user, tokens } = authResult;

    // Set refresh token in HTTP-only cookie for extra security
    res.cookie("refreshToken", tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax", // Change from "strict" to "lax" to allow cross-domain login redirects
      domain:
        process.env.NODE_ENV === "production"
          ? process.env.COOKIE_DOMAIN || undefined
          : undefined,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(200).json({
      success: true,
      accessToken: tokens.accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
      },
      message: "Login successful",
    });
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Token refresh route
authRouter.post("/refresh", async (req: Request, res: Response) => {
  try {
    // Get refresh token from cookie or request body
    const refreshToken = req.cookies?.refreshToken || req.body.refreshToken;

    if (!refreshToken) {
      res.status(401).json({
        success: false,
        message: "Refresh token required",
      });
      return;
    }

    // Generate new access token
    const accessToken = await AuthService.refreshAccessToken(refreshToken);

    if (!accessToken) {
      res.status(401).json({
        success: false,
        message: "Invalid refresh token",
      });
      return;
    }

    res.status(200).json({
      success: true,
      accessToken,
    });
  } catch (error) {
    console.error("Refresh token error:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// Logout route
authRouter.post(
  "/logout",
  authMiddleware,
  async (req: Request, res: Response) => {
    try {
      const userId = new Types.ObjectId((req as any).user.sub);
      await AuthService.logout(userId);

      // Clear the refresh token cookie
      res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        domain:
          process.env.NODE_ENV === "production"
            ? process.env.COOKIE_DOMAIN || undefined
            : undefined,
      });

      res.status(200).json({
        success: true,
        message: "Logged out successfully",
      });
    } catch (error) {
      console.error("Logout error:", error);
      res.status(500).json({
        success: false,
        message: "Error logging out",
      });
    }
  }
);

// Verify token route (useful for frontend to check if token is still valid)
authRouter.get("/verify", authMiddleware, (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    user: (req as any).user,
  });
});

export default authRouter;
