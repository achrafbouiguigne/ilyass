import { Request, Response, NextFunction } from "express";
import { prisma } from "../db";
import { sendSuccess, sendError } from "../utils/response";
import { createAuditLog } from "../utils/audit";

export async function getAllItems(req: Request, res: Response, next: NextFunction): Promise<any> {
  const search = req.query.search as string;

  try {
    const items = await prisma.inventoryItem.findMany({
      where: search
        ? {
            OR: [
              { name: { contains: search } },
              { sku: { contains: search } },
              { description: { contains: search } },
              { location: { contains: search } },
            ],
          }
        : undefined,
      orderBy: { updatedAt: "desc" },
    });

    return sendSuccess(res, items, "Inventory items retrieved successfully");
  } catch (error) {
    next(error);
  }
}

export async function getItemById(req: Request, res: Response, next: NextFunction): Promise<any> {
  const { id } = req.params;

  try {
    const item = await prisma.inventoryItem.findUnique({ where: { id } });
    if (!item) {
      return sendError(res, "Inventory item not found", 404);
    }

    return sendSuccess(res, item, "Inventory item retrieved successfully");
  } catch (error) {
    next(error);
  }
}

export async function getItemBySku(req: Request, res: Response, next: NextFunction): Promise<any> {
  const { sku } = req.params;

  try {
    const item = await prisma.inventoryItem.findUnique({ where: { sku } });
    if (!item) {
      return sendError(res, "Inventory item with that SKU not found", 404);
    }

    return sendSuccess(res, item, "Inventory item retrieved successfully");
  } catch (error) {
    next(error);
  }
}

export async function createItem(req: Request, res: Response, next: NextFunction): Promise<any> {
  const { sku, name, description, quantity, price, location } = req.body;
  const user = req.user; // Authenticated user
  const ipAddress = req.ip || "unknown";

  if (!user) {
    return sendError(res, "Unauthorized context missing", 401);
  }

  try {
    const existingSku = await prisma.inventoryItem.findUnique({ where: { sku } });
    if (existingSku) {
      return sendError(res, "Item with this SKU already exists", 400);
    }

    // Prisma parameters input automatically. Guaranteed SQL Injection protection.
    const newItem = await prisma.inventoryItem.create({
      data: {
        sku,
        name,
        description: description || "",
        quantity,
        price,
        location,
      },
    });

    await createAuditLog({
      action: "INVENTORY_CREATE",
      userId: user.userId,
      userEmail: user.email,
      ipAddress,
      details: `Created inventory item '${name}' (SKU: ${sku}, Quantity: ${quantity}, Price: $${price})`,
    });

    return sendSuccess(res, newItem, "Inventory item created successfully", 201);
  } catch (error) {
    next(error);
  }
}

export async function updateItem(req: Request, res: Response, next: NextFunction): Promise<any> {
  const { id } = req.params;
  const { sku, name, description, quantity, price, location } = req.body;
  const user = req.user;
  const ipAddress = req.ip || "unknown";

  if (!user) {
    return sendError(res, "Unauthorized context missing", 401);
  }

  try {
    const existingItem = await prisma.inventoryItem.findUnique({ where: { id } });
    if (!existingItem) {
      return sendError(res, "Inventory item not found", 404);
    }

    if (sku && sku !== existingItem.sku) {
      const existingSku = await prisma.inventoryItem.findUnique({ where: { sku } });
      if (existingSku) {
        return sendError(res, "Another item with this SKU already exists", 400);
      }
    }

    // Build changes summary for audit log
    const changes: string[] = [];
    if (sku && sku !== existingItem.sku) changes.push(`SKU: ${existingItem.sku} -> ${sku}`);
    if (name && name !== existingItem.name) changes.push(`Name: ${existingItem.name} -> ${name}`);
    if (quantity !== undefined && quantity !== existingItem.quantity) changes.push(`Qty: ${existingItem.quantity} -> ${quantity}`);
    if (price !== undefined && price !== existingItem.price) changes.push(`Price: $${existingItem.price} -> $${price}`);
    if (location && location !== existingItem.location) changes.push(`Loc: ${existingItem.location} -> ${location}`);

    const updatedItem = await prisma.inventoryItem.update({
      where: { id },
      data: {
        sku,
        name,
        description,
        quantity,
        price,
        location,
      },
    });

    if (changes.length > 0) {
      await createAuditLog({
        action: "INVENTORY_UPDATE",
        userId: user.userId,
        userEmail: user.email,
        ipAddress,
        details: `Updated item '${updatedItem.name}' (SKU: ${updatedItem.sku}). Changes: ${changes.join(", ")}`,
      });
    }

    return sendSuccess(res, updatedItem, "Inventory item updated successfully");
  } catch (error) {
    next(error);
  }
}

export async function deleteItem(req: Request, res: Response, next: NextFunction): Promise<any> {
  const { id } = req.params;
  const user = req.user;
  const ipAddress = req.ip || "unknown";

  if (!user) {
    return sendError(res, "Unauthorized context missing", 401);
  }

  try {
    const existingItem = await prisma.inventoryItem.findUnique({ where: { id } });
    if (!existingItem) {
      return sendError(res, "Inventory item not found", 404);
    }

    await prisma.inventoryItem.delete({ where: { id } });

    await createAuditLog({
      action: "INVENTORY_DELETE",
      userId: user.userId,
      userEmail: user.email,
      ipAddress,
      details: `Deleted inventory item '${existingItem.name}' (SKU: ${existingItem.sku})`,
    });

    return sendSuccess(res, null, "Inventory item deleted successfully");
  } catch (error) {
    next(error);
  }
}
