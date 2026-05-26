import { Router } from "express";
import { db, inventoryOilsTable, inventoryBottlesTable, packagingItemsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateOilBody, UpdateOilBody,
  CreateBottleBody, UpdateBottleBody,
  CreatePackagingBody, UpdatePackagingBody,
} from "@workspace/api-zod";

const router = Router();

// ─── Oils ─────────────────────────────────────────────────────────────────────
router.get("/inventory/oils", async (_req, res) => {
  const oils = await db.select().from(inventoryOilsTable);
  res.json(oils.map(formatOil));
});

router.post("/inventory/oils", async (req, res) => {
  const body = CreateOilBody.parse(req.body);
  const [oil] = await db
    .insert(inventoryOilsTable)
    .values({
      ...body,
      costPrice: String(body.costPrice),
      quantityRemaining: String(body.quantityRemaining),
      reorderLevel: String(body.reorderLevel),
    })
    .returning();
  res.status(201).json(formatOil(oil));
});

router.patch("/inventory/oils/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const body = UpdateOilBody.parse(req.body);

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (body.oilName != null) updateData.oilName = body.oilName;
  if (body.supplier != null) updateData.supplier = body.supplier;
  if (body.costPrice != null) updateData.costPrice = String(body.costPrice);
  if (body.quantityRemaining != null) updateData.quantityRemaining = String(body.quantityRemaining);
  if (body.reorderLevel != null) updateData.reorderLevel = String(body.reorderLevel);
  if (body.batchNumber != null) updateData.batchNumber = body.batchNumber;

  const [oil] = await db.update(inventoryOilsTable).set(updateData).where(eq(inventoryOilsTable.id, id)).returning();
  if (!oil) { res.status(404).json({ error: "Oil not found" }); return; }
  res.json(formatOil(oil));
});

router.delete("/inventory/oils/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [deleted] = await db.delete(inventoryOilsTable).where(eq(inventoryOilsTable.id, id)).returning();
  if (!deleted) { res.status(404).json({ error: "Oil not found" }); return; }
  res.status(204).end();
});

// ─── Bottles ──────────────────────────────────────────────────────────────────
router.get("/inventory/bottles", async (_req, res) => {
  const bottles = await db.select().from(inventoryBottlesTable);
  res.json(bottles.map(formatBottle));
});

router.post("/inventory/bottles", async (req, res) => {
  const body = CreateBottleBody.parse(req.body);
  const [bottle] = await db
    .insert(inventoryBottlesTable)
    .values({ ...body, bottleCost: String(body.bottleCost) })
    .returning();
  res.status(201).json(formatBottle(bottle));
});

router.patch("/inventory/bottles/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const body = UpdateBottleBody.parse(req.body);

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (body.availableStock != null) updateData.availableStock = body.availableStock;
  if (body.bottleCost != null) updateData.bottleCost = String(body.bottleCost);
  if (body.supplier != null) updateData.supplier = body.supplier;
  if (body.reorderLevel != null) updateData.reorderLevel = body.reorderLevel;

  const [bottle] = await db.update(inventoryBottlesTable).set(updateData).where(eq(inventoryBottlesTable.id, id)).returning();
  if (!bottle) { res.status(404).json({ error: "Bottle not found" }); return; }
  res.json(formatBottle(bottle));
});

router.delete("/inventory/bottles/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [deleted] = await db.delete(inventoryBottlesTable).where(eq(inventoryBottlesTable.id, id)).returning();
  if (!deleted) { res.status(404).json({ error: "Bottle not found" }); return; }
  res.status(204).end();
});

// ─── Packaging ────────────────────────────────────────────────────────────────
router.get("/inventory/packaging", async (_req, res) => {
  const items = await db.select().from(packagingItemsTable);
  res.json(items.map(formatPackaging));
});

router.post("/inventory/packaging", async (req, res) => {
  const body = CreatePackagingBody.parse(req.body);
  const [item] = await db
    .insert(packagingItemsTable)
    .values({
      ...body,
      costPerUnit: String(body.costPerUnit ?? 0),
      stockQuantity: body.stockQuantity ?? 0,
      reorderLevel: body.reorderLevel ?? 10,
    })
    .returning();
  res.status(201).json(formatPackaging(item));
});

router.patch("/inventory/packaging/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const body = UpdatePackagingBody.parse(req.body);

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (body.name != null) updateData.name = body.name;
  if (body.category != null) updateData.category = body.category;
  if (body.stockQuantity != null) updateData.stockQuantity = body.stockQuantity;
  if (body.reorderLevel != null) updateData.reorderLevel = body.reorderLevel;
  if (body.costPerUnit != null) updateData.costPerUnit = String(body.costPerUnit);
  if (body.supplier != null) updateData.supplier = body.supplier;

  const [item] = await db.update(packagingItemsTable).set(updateData).where(eq(packagingItemsTable.id, id)).returning();
  if (!item) { res.status(404).json({ error: "Packaging item not found" }); return; }
  res.json(formatPackaging(item));
});

router.delete("/inventory/packaging/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [deleted] = await db.delete(packagingItemsTable).where(eq(packagingItemsTable.id, id)).returning();
  if (!deleted) { res.status(404).json({ error: "Packaging item not found" }); return; }
  res.status(204).end();
});

// ─── Formatters ───────────────────────────────────────────────────────────────
function formatOil(o: typeof inventoryOilsTable.$inferSelect) {
  return {
    ...o,
    costPrice: parseFloat(String(o.costPrice)),
    quantityRemaining: parseFloat(String(o.quantityRemaining)),
    quantityUsed: parseFloat(String(o.quantityUsed)),
    reorderLevel: parseFloat(String(o.reorderLevel)),
    updatedAt: o.updatedAt.toISOString(),
  };
}

function formatBottle(b: typeof inventoryBottlesTable.$inferSelect) {
  return {
    ...b,
    bottleCost: parseFloat(String(b.bottleCost)),
    updatedAt: b.updatedAt.toISOString(),
  };
}

function formatPackaging(p: typeof packagingItemsTable.$inferSelect) {
  return {
    ...p,
    costPerUnit: parseFloat(String(p.costPerUnit)),
    updatedAt: p.updatedAt.toISOString(),
  };
}

export default router;
