import { Router } from "express";
import { db, inventoryOilsTable, inventoryBottlesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateOilBody, UpdateOilBody,
  CreateBottleBody, UpdateBottleBody,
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
  if (body.oilName !== null && body.oilName !== undefined) updateData.oilName = body.oilName;
  if (body.supplier !== null && body.supplier !== undefined) updateData.supplier = body.supplier;
  if (body.costPrice !== null && body.costPrice !== undefined) updateData.costPrice = String(body.costPrice);
  if (body.quantityRemaining !== null && body.quantityRemaining !== undefined) updateData.quantityRemaining = String(body.quantityRemaining);
  if (body.reorderLevel !== null && body.reorderLevel !== undefined) updateData.reorderLevel = String(body.reorderLevel);
  if (body.batchNumber !== null && body.batchNumber !== undefined) updateData.batchNumber = body.batchNumber;

  const [oil] = await db
    .update(inventoryOilsTable)
    .set(updateData)
    .where(eq(inventoryOilsTable.id, id))
    .returning();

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
    .values({
      ...body,
      bottleCost: String(body.bottleCost),
    })
    .returning();
  res.status(201).json(formatBottle(bottle));
});

router.patch("/inventory/bottles/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const body = UpdateBottleBody.parse(req.body);

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (body.availableStock !== null && body.availableStock !== undefined) updateData.availableStock = body.availableStock;
  if (body.bottleCost !== null && body.bottleCost !== undefined) updateData.bottleCost = String(body.bottleCost);
  if (body.supplier !== null && body.supplier !== undefined) updateData.supplier = body.supplier;
  if (body.reorderLevel !== null && body.reorderLevel !== undefined) updateData.reorderLevel = body.reorderLevel;

  const [bottle] = await db
    .update(inventoryBottlesTable)
    .set(updateData)
    .where(eq(inventoryBottlesTable.id, id))
    .returning();

  if (!bottle) { res.status(404).json({ error: "Bottle not found" }); return; }
  res.json(formatBottle(bottle));
});

router.delete("/inventory/bottles/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [deleted] = await db.delete(inventoryBottlesTable).where(eq(inventoryBottlesTable.id, id)).returning();
  if (!deleted) { res.status(404).json({ error: "Bottle not found" }); return; }
  res.status(204).end();
});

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

export default router;
