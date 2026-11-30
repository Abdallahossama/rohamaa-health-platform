import UserModel from "../models/UsersModel";
import RefreshTokenModel from "../models/RefreshTokenModel";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { Types } from "mongoose";
import { JWT_SECRET, REFRESH_TOKEN_SECRET as REFRESH_SECRET } from "../config/env";

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

class AuthService {
  // Secrets are validated at startup by config/env (fail fast if missing) — they
  // are never empty strings here.
  private readonly ACCESS_TOKEN_SECRET = JWT_SECRET;
  private readonly REFRESH_TOKEN_SECRET = REFRESH_SECRET;
  private readonly ACCESS_TOKEN_EXPIRY = "15m"; // Short-lived
  private readonly REFRESH_TOKEN_EXPIRY = "7d"; // Longer-lived

  async login(email: string, password: string): Promise<any> {
    // Check if user exists
    const user: any = await UserModel.findOne({
      $or: [{ email }, { personId: email }],
    });
    if (!user) {
      return null;
    }

    const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return null;

    // Check if user is active
    if (user.status !== "active") {
      return { error: "INACTIVE_ACCOUNT" };
    }

    // Generate tokens
    const tokens = await this.generateTokens(user._id, {
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
    });

    return { user, tokens };
  }

  async generateTokens(
    userId: Types.ObjectId,
    payload: any
  ): Promise<TokenPair> {
    // Generate access token
    const accessToken = jwt.sign(
      { ...payload, sub: userId },
      this.ACCESS_TOKEN_SECRET,
      { expiresIn: this.ACCESS_TOKEN_EXPIRY }
    );

    // Generate refresh token
    const refreshToken = jwt.sign({ sub: userId }, this.REFRESH_TOKEN_SECRET, {
      expiresIn: this.REFRESH_TOKEN_EXPIRY,
    });

    // Store refresh token in database
    await this.storeRefreshToken(userId, refreshToken);

    return { accessToken, refreshToken };
  }

  private async storeRefreshToken(
    userId: Types.ObjectId,
    token: string
  ): Promise<void> {
    // Store hashed version of token for additional security
    const hashedToken = await bcrypt.hash(token, 10);

    // Remove old refresh tokens for this user (optional)
    await RefreshTokenModel.deleteMany({ userId });

    // Store new refresh token
    await RefreshTokenModel.create({
      userId,
      token: hashedToken,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    });
  }

  async refreshAccessToken(refreshToken: string): Promise<string | null> {
    try {
      // Verify refresh token
      const decoded = jwt.verify(refreshToken, this.REFRESH_TOKEN_SECRET) as {
        sub: string;
      };
      const userId = new Types.ObjectId(decoded.sub);

      // Get user
      const user = await UserModel.findById(userId);
      if (!user) return null;

      // Check if refresh token exists in database
      const tokenExists = await this.validateRefreshToken(userId, refreshToken);
      if (!tokenExists) return null;

      // Generate new access token
      const accessToken = jwt.sign(
        {
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          sub: userId,
        },
        this.ACCESS_TOKEN_SECRET,
        { expiresIn: this.ACCESS_TOKEN_EXPIRY }
      );

      return accessToken;
    } catch (error) {
      console.error("Error refreshing token:", error);
      return null;
    }
  }

  private async validateRefreshToken(
    userId: Types.ObjectId,
    token: string
  ): Promise<boolean> {
    const storedToken = await RefreshTokenModel.findOne({ userId });
    if (!storedToken) return false;

    // Compare token with hashed version in database
    const isValid = await bcrypt.compare(token, storedToken.token);
    return isValid;
  }

  async logout(userId: Types.ObjectId): Promise<boolean> {
    try {
      // Remove refresh tokens for this user
      await RefreshTokenModel.deleteMany({ userId });
      return true;
    } catch (error) {
      console.error("Error during logout:", error);
      return false;
    }
  }

  async verifyAccessToken(token: string): Promise<any> {
    try {
      return jwt.verify(token, this.ACCESS_TOKEN_SECRET);
    } catch (error) {
      return null;
    }
  }
}

export default new AuthService();
