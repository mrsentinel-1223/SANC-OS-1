import { pgTable, serial, text, integer, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const inventoryOilsTable = pgTable("inventory_oils", {
  id: serial("id").primaryKey(),
  oilName: text("oil_name").notNull(),
  supplier: text("supplier"),
  costPrice: numeric("cost_price", { precision: 10, scale: 2 }).notNull().default("0"),
  quantityRemaining: numeric("quantity_remaining", { precision: 10, scale: 3 }).notNull().default("0"),
  quantityUsed: numeric("quantity_used", { precision: 10, scale: 3 }).notNull().default("0"),
  reorderLevel: numeric("reorder_level", { precision: 10, scale: 3 }).notNull().default("0"),
  batchNumber: text("batch_number"),
  unit: text("unit").notNull().default("ml"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const inventoryBottlesTable = pgTable("inventory_bottles", {
  id: serial("id").primaryKey(),
  bottleSize: text("bottle_size").notNull(),
  availableStock: integer("available_stock").notNull().default(0),
  usedStock: integer("used_stock").notNull().default(0),
  bottleCost: numeric("bottle_cost", { precision: 10, scale: 2 }).notNull().default("0"),
  supplier: text("supplier"),
  reorderLevel: integer("reorder_level").notNull().default(10),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const packagingItemsTable = pgTable("packaging_items", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull().default("box"),
  stockQuantity: integer("stock_quantity").notNull().default(0),
  usedQuantity: integer("used_quantity").notNull().default(0),
  reorderLevel: integer("reorder_level").notNull().default(10),
  costPerUnit: numeric("cost_per_unit", { precision: 10, scale: 2 }).notNull().default("0"),
  supplier: text("supplier"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertOilSchema = createInsertSchema(inventoryOilsTable).omit({ id: true, updatedAt: true, quantityUsed: true });
export type InsertOil = z.infer<typeof insertOilSchema>;
export type OilInventory = typeof inventoryOilsTable.$inferSelect;

export const insertBottleSchema = createInsertSchema(inventoryBottlesTable).omit({ id: true, updatedAt: true, usedStock: true });
export type InsertBottle = z.infer<typeof insertBottleSchema>;
export type BottleInventory = typeof inventoryBottlesTable.$inferSelect;

export const insertPackagingSchema = createInsertSchema(packagingItemsTable).omit({ id: true, updatedAt: true, usedQuantity: true });
export type InsertPackaging = z.infer<typeof insertPackagingSchema>;
export type PackagingItem = typeof packagingItemsTable.$inferSelect;
