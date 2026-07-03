import { prisma } from "../db";

export interface AuditLogParams {
  action: string;
  userId?: string;
  userEmail: string;
  ipAddress: string;
  details: string;
}

export async function createAuditLog(params: AuditLogParams): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        action: params.action,
        userId: params.userId || null,
        userEmail: params.userEmail,
        ipAddress: params.ipAddress,
        details: params.details,
      },
    });
  } catch (error) {
    // Avoid crashing the request if writing the audit log fails
    console.error("Failed to create audit log in DB:", error);
  }
}
