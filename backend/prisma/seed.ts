import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding started...");

  // Clear existing data (in order of relations)
  await prisma.refreshToken.deleteMany({});
  await prisma.auditLog.deleteMany({});
  await prisma.inventoryItem.deleteMany({});
  await prisma.user.deleteMany({});

  // Seed Users
  const salt = await bcrypt.genSalt(10);
  
  const adminPasswordHash = await bcrypt.hash("AdminPassword123!", salt);
  const managerPasswordHash = await bcrypt.hash("ManagerPassword123!", salt);
  const viewerPasswordHash = await bcrypt.hash("ViewerPassword123!", salt);

  const admin = await prisma.user.create({
    data: {
      email: "admin@inventory.secure",
      passwordHash: adminPasswordHash,
      role: "Admin",
    },
  });

  const manager = await prisma.user.create({
    data: {
      email: "manager@inventory.secure",
      passwordHash: managerPasswordHash,
      role: "Manager",
    },
  });

  const viewer = await prisma.user.create({
    data: {
      email: "viewer@inventory.secure",
      passwordHash: viewerPasswordHash,
      role: "Viewer",
    },
  });

  console.log("Users seeded successfully:", { admin: admin.email, manager: manager.email, viewer: viewer.email });

  // Seed Inventory Items
  const items = [
    {
      sku: "LAP-DELL-XPS15",
      name: "Dell XPS 15 Laptop",
      description: "15.6 inch Display, 16GB RAM, 512GB SSD, Intel Core i7",
      quantity: 15,
      price: 1299.99,
      location: "Aisle 3, Shelf B",
    },
    {
      sku: "MON-ASUS-27",
      name: "Asus 27\" 4K Monitor",
      description: "IPS Panel, HDR400, 60Hz, HDMI/DisplayPort",
      quantity: 25,
      price: 349.99,
      location: "Aisle 1, Shelf D",
    },
    {
      sku: "KEY-LOGI-MX",
      name: "Logitech MX Keys Keyboard",
      description: "Wireless, Backlit, Multi-device, Quiet Keys",
      quantity: 50,
      price: 99.99,
      location: "Aisle 5, Shelf A",
    },
    {
      sku: "MOU-LOGI-MX3",
      name: "Logitech MX Master 3S Mouse",
      description: "Wireless Ergonomic Mouse, 8K DPI, Ultra-quiet clicks",
      quantity: 45,
      price: 99.99,
      location: "Aisle 5, Shelf A",
    },
  ];

  for (const item of items) {
    await prisma.inventoryItem.create({
      data: item,
    });
  }

  console.log("Inventory items seeded successfully.");

  // Seed first security audit log
  await prisma.auditLog.create({
    data: {
      action: "SYSTEM_INIT",
      userEmail: "system",
      ipAddress: "127.0.0.1",
      details: "Initial database seed completed successfully with Admin, Manager, and Viewer users.",
    },
  });

  console.log("Seeding complete!");
}

main()
  .catch((e) => {
    console.error("Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
