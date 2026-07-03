import { Request, Response, NextFunction } from "express";
import { sendError } from "../utils/response";

export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): any {
  console.error("Unhandle/Internal Error:", err);

  const status = err.status || 500;
  const message = err.message || "Internal Server Error";

  // Prevent leaking debug/sensitive errors to production clients (OWASP A05:2021)
  const isProd = process.env.NODE_ENV === "production";
  
  return sendError(
    res,
    isProd ? "An internal server error occurred" : message,
    status,
    isProd ? null : { stack: err.stack, originalError: err.message || err }
  );
}
