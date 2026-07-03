import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "./auth";
import { sendError } from "../utils/response";
import { createAuditLog } from "../utils/audit";

export const authorize = (allowedRoles: string[]) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> => {
    if (!req.user) {
      return sendError(res, "User authentication context missing", 500);
    }

    const { role, userId, email } = req.user;

    if (!allowedRoles.includes(role)) {
      // Security Incident: Log unauthorized access attempt
      await createAuditLog({
        action: "UNAUTHORIZED_ACCESS_ATTEMPT",
        userId,
        userEmail: email,
        ipAddress: req.ip || "unknown",
        details: `User attempted to access restricted endpoint: ${req.method} ${req.originalUrl}. Required roles: [${allowedRoles.join(", ")}], actual role: '${role}'.`,
      });

      return sendError(res, "Access denied. Insufficient permissions.", 403);
    }

    return next();
  };
};
