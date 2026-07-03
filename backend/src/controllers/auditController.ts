import { Request, Response, NextFunction } from "express";
import { prisma } from "../db";
import { sendSuccess } from "../utils/response";

export async function getAuditLogs(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<any> {
  try {
    // Return the latest 200 logs to preserve server memory and database performance
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return sendSuccess(res, logs, "Audit logs retrieved successfully");
  } catch (error) {
    next(error);
  }
}
