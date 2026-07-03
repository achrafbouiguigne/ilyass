import { Request, Response, NextFunction } from "express";
import { prisma } from "../db";
import { verifyPassword, hashPassword } from "../utils/password";
import {
  generateAccessToken,
} from "../utils/jwt";
import { sendSuccess, sendError } from "../utils/response";
import { createAuditLog } from "../utils/audit";

export async function login(req: Request, res: Response, next: NextFunction): Promise<any> {
  const { email, password } = req.body;
  const ipAddress = req.ip || "unknown";

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      await createAuditLog({
        action: "USER_LOGIN_FAILED",
        userEmail: email,
        ipAddress,
        details: `Login attempt failed: Email not found.`,
      });
      return sendError(res, "Invalid email or password", 401);
    }

    const isPasswordValid = await verifyPassword(password, user.passwordHash);
    if (!isPasswordValid) {
      await createAuditLog({
        action: "USER_LOGIN_FAILED",
        userId: user.id,
        userEmail: email,
        ipAddress,
        details: `Login attempt failed: Incorrect password.`,
      });
      return sendError(res, "Invalid email or password", 401);
    }

    // Generate token payloads
    const accessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    const tokenValue = Math.random().toString(36).substring(2) + Date.now().toString(36);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await prisma.refreshToken.create({
      data: {
        token: tokenValue,
        userId: user.id,
        expiresAt,
      },
    });

    // Write successful login audit
    await createAuditLog({
      action: "USER_LOGIN",
      userId: user.id,
      userEmail: user.email,
      ipAddress,
      details: `User logged in successfully from IP ${ipAddress}.`,
    });

    // Check if the client is mobile
    const clientType = req.headers["x-client-type"];
    const isMobile = clientType === "mobile";

    if (!isMobile) {
      // Set secure HTTP-only cookie for Web
      res.cookie("refreshToken", tokenValue, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      return sendSuccess(res, {
        accessToken,
        user: { id: user.id, email: user.email, role: user.role },
      }, "Logged in successfully");
    } else {
      // For Mobile, return refresh token in body so it can be stored in SecureStore
      return sendSuccess(res, {
        accessToken,
        refreshToken: tokenValue,
        user: { id: user.id, email: user.email, role: user.role },
      }, "Logged in successfully");
    }
  } catch (error) {
    next(error);
  }
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<any> {
  const { email, password, role } = req.body;
  const ipAddress = req.ip || "unknown";
  const currentUser = req.user; // Set by authenticate middleware

  try {
    // Only Admin users can create accounts (RBAC enforced here and middleware)
    if (!currentUser || currentUser.role !== "Admin") {
      return sendError(res, "Only administrators can register new users", 403);
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return sendError(res, "Email already in use", 400);
    }

    const passwordHash = await hashPassword(password);
    const newUser = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role,
      },
    });

    await createAuditLog({
      action: "USER_REGISTER",
      userId: currentUser.userId,
      userEmail: currentUser.email,
      ipAddress,
      details: `Admin registered new user: ${email} with role '${role}'.`,
    });

    return sendSuccess(res, {
      user: { id: newUser.id, email: newUser.email, role: newUser.role },
    }, "User registered successfully", 201);
  } catch (error) {
    next(error);
  }
}

export async function refresh(req: Request, res: Response, next: NextFunction): Promise<any> {
  const ipAddress = req.ip || "unknown";
  
  // Extract refresh token from cookies (web) or authorization headers (mobile client fallback)
  let tokenValue = req.cookies.refreshToken;
  const clientType = req.headers["x-client-type"];
  const isMobile = clientType === "mobile";

  if (isMobile && req.headers["x-refresh-token"]) {
    tokenValue = req.headers["x-refresh-token"] as string;
  }

  if (!tokenValue) {
    return sendError(res, "Refresh token missing", 401);
  }

  try {
    // Look up token in DB
    const dbToken = await prisma.refreshToken.findUnique({
      where: { token: tokenValue },
      include: { user: true },
    });

    // Handle token reuse or non-existent token (Security Incident!)
    if (!dbToken || dbToken.revoked || dbToken.expiresAt < new Date()) {
      if (dbToken && dbToken.userId) {
        // Revoke all tokens for this user if potential theft is detected
        await prisma.refreshToken.deleteMany({ where: { userId: dbToken.userId } });
        await createAuditLog({
          action: "REFRESH_TOKEN_THEFT_DETECTED",
          userId: dbToken.userId,
          userEmail: dbToken.user.email,
          ipAddress,
          details: `Revoked or expired token reuse attempt from IP ${ipAddress}. All tokens revoked for security.`,
        });
      }
      return sendError(res, "Invalid or expired refresh token", 401);
    }

    // Refresh Token Rotation (RTR): Delete old token
    await prisma.refreshToken.delete({ where: { id: dbToken.id } });

    // Generate new Access and Refresh tokens
    const accessToken = generateAccessToken({
      userId: dbToken.user.id,
      email: dbToken.user.email,
      role: dbToken.user.role,
    });

    const newTokenValue = Math.random().toString(36).substring(2) + Date.now().toString(36);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await prisma.refreshToken.create({
      data: {
        token: newTokenValue,
        userId: dbToken.user.id,
        expiresAt,
      },
    });

    if (!isMobile) {
      res.cookie("refreshToken", newTokenValue, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      return sendSuccess(res, {
        accessToken,
        user: { id: dbToken.user.id, email: dbToken.user.email, role: dbToken.user.role },
      }, "Token refreshed successfully");
    } else {
      return sendSuccess(res, {
        accessToken,
        refreshToken: newTokenValue,
        user: { id: dbToken.user.id, email: dbToken.user.email, role: dbToken.user.role },
      }, "Token refreshed successfully");
    }
  } catch (error) {
    next(error);
  }
}

export async function logout(req: Request, res: Response, next: NextFunction): Promise<any> {
  let tokenValue = req.cookies.refreshToken;
  const clientType = req.headers["x-client-type"];
  const isMobile = clientType === "mobile";

  if (isMobile && req.headers["x-refresh-token"]) {
    tokenValue = req.headers["x-refresh-token"] as string;
  }

  try {
    if (tokenValue) {
      // Delete token from database
      await prisma.refreshToken.deleteMany({
        where: { token: tokenValue },
      });
    }

    if (req.user) {
      await createAuditLog({
        action: "USER_LOGOUT",
        userId: req.user.userId,
        userEmail: req.user.email,
        ipAddress: req.ip || "unknown",
        details: "User logged out successfully.",
      });
    }

    if (!isMobile) {
      res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
      });
    }

    return sendSuccess(res, null, "Logged out successfully");
  } catch (error) {
    next(error);
  }
}

export async function getMe(req: Request, res: Response, next: NextFunction): Promise<any> {
  const user = req.user;
  if (!user) {
    return sendError(res, "Unauthorized", 401);
  }

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.userId },
      select: { id: true, email: true, role: true, createdAt: true },
    });

    if (!dbUser) {
      return sendError(res, "User not found", 404);
    }

    return sendSuccess(res, dbUser, "Profile retrieved successfully");
  } catch (error) {
    next(error);
  }
}
