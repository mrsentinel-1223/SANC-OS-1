import { pgTable, serial, text, integer, numeric, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const productsTable = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category"),
  description: text("description"),
  oilId: integer("oil_id"),
  costPrice20ml: numeric("cost_price_20ml", { precision: 10, scale: 2 }).notNull().default("0"),
  costPrice30ml: numeric("cost_price_30ml", { precision: 10, scale: 2 }).notNull().default("0"),
  costPrice50ml: numeric("cost_price_50ml", { precision: 10, scale: 2 }).notNull().default("0"),
  sellingPrice20ml: numeric("selling_price_20ml", { precision: 10, scale: 2 }).notNull().default("0"),
  sellingPrice30ml: numeric("selling_price_30ml", { precision: 10, scale: 2 }).notNull().default("0"),
  sellingPrice50ml: numeric("selling_price_50ml", { precision: 10, scale: 2 }).notNull().default("0"),
  totalSold: integer("total_sold").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertProductSchema = createInsertSchema(productsTable).omit({ id: true, createdAt: true, totalSold: true });
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof productsTable.$inferSelect;
