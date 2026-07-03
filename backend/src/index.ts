import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";

dotenv.config();

import { login, register, refresh, logout, getMe } from "./controllers/authController";
import {
  getAllItems,
  getItemById,
  getItemBySku,
  createItem,
  updateItem,
  deleteItem,
} from "./controllers/inventoryController";
import { getAuditLogs } from "./controllers/auditController";

import { authenticate } from "./middleware/auth";
import { authorize } from "./middleware/rbac";
import { validate } from "./middleware/validation";
import { authLimiter, apiLimiter } from "./middleware/rateLimit";
import { errorHandler } from "./middleware/errorHandler";

import { loginSchema, registerSchema } from "./schemas/auth";
import { inventoryItemSchema, updateInventoryItemSchema } from "./schemas/inventory";

const app = express();
const port = process.env.PORT || 5000;

// Helmet with strict Content Security Policy (CSP) & Clickjacking prevention
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:"],
        connectSrc: ["'self'", process.env.FRONTEND_URL || "http://localhost:5173"],
      },
    },
    crossOriginEmbedderPolicy: true,
    crossOriginOpenerPolicy: { policy: "same-origin" },
    crossOriginResourcePolicy: { policy: "same-origin" },
    dnsPrefetchControl: { allow: false },
    frameguard: { action: "deny" },
    hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
    ieNoOpen: true,
    noSniff: true,
    referrerPolicy: { policy: "no-referrer" },
    xssFilter: true,
  })
);

// Strict CORS whitelisting
const allowedOrigins = [process.env.FRONTEND_URL || "http://localhost:5173"];
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile clients, Postman/Insomnia, etc.)
      if (!origin) return callback(null, true);
      if (allowedOrigins.indexOf(origin) !== -1) {
        return callback(null, true);
      } else {
        return callback(new Error("Blocked by CORS policy"));
      }
    },
    credentials: true,
  })
);

// Body parsing with max size limits to mitigate payload injection / memory DoS
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

// Basic Health Check (Unauthenticated)
app.get("/health", (_req, res) => {
  res.status(200).json({ status: "healthy", timestamp: new Date() });
});

// AUTHENTICATION ENDPOINTS
app.post(
  "/api/auth/register",
  authenticate,
  authorize(["Admin"]),
  validate(registerSchema),
  register
);
app.post("/api/auth/login", authLimiter, validate(loginSchema), login);
app.post("/api/auth/refresh", authLimiter, refresh);
app.post("/api/auth/logout", logout);
app.get("/api/auth/me", authenticate, getMe);

// INVENTORY CRUD ENDPOINTS
app.get("/api/inventory", authenticate, apiLimiter, getAllItems);
app.get("/api/inventory/:id", authenticate, apiLimiter, getItemById);
app.get("/api/inventory/sku/:sku", authenticate, apiLimiter, getItemBySku);
app.post(
  "/api/inventory",
  authenticate,
  authorize(["Admin", "Manager"]),
  validate(inventoryItemSchema),
  createItem
);
app.put(
  "/api/inventory/:id",
  authenticate,
  authorize(["Admin", "Manager"]),
  validate(updateInventoryItemSchema),
  updateItem
);
app.delete("/api/inventory/:id", authenticate, authorize(["Admin"]), deleteItem);

// SYSTEM SECURITY AUDIT TRAIL ENDPOINTS
app.get("/api/audit-logs", authenticate, authorize(["Admin"]), apiLimiter, getAuditLogs);

// Global Error Handler catches all uncaught route issues and prevents stack traces leakage
app.use(errorHandler);

// Listen on all networks to make it accessible to local Expo Go devices
app.listen(Number(port), "0.0.0.0", () => {
  console.log(`[Server] listening on http://0.0.0.0:${port}`);
});
