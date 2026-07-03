import { z } from "zod";

export const inventoryItemSchema = z.object({
  body: z.object({
    sku: z
      .string({ required_error: "SKU is required" })
      .min(3, "SKU must be at least 3 characters")
      .max(30, "SKU must not exceed 30 characters")
      .regex(/^[A-Z0-9-]+$/, "SKU must contain only uppercase letters, numbers, and hyphens"),
    name: z
      .string({ required_error: "Name is required" })
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name must not exceed 100 characters"),
    description: z
      .string()
      .max(500, "Description must not exceed 500 characters")
      .default(""),
    quantity: z
      .number({ required_error: "Quantity is required" })
      .int("Quantity must be an integer")
      .nonnegative("Quantity cannot be negative"),
    price: z
      .number({ required_error: "Price is required" })
      .positive("Price must be greater than zero"),
    location: z
      .string({ required_error: "Location is required" })
      .min(2, "Location must be at least 2 characters")
      .max(50, "Location must not exceed 50 characters"),
  }),
});

export const updateInventoryItemSchema = z.object({
  body: inventoryItemSchema.shape.body.partial(),
});

export type InventoryItemInput = z.infer<typeof inventoryItemSchema>;
export type UpdateInventoryItemInput = z.infer<typeof updateInventoryItemSchema>;
