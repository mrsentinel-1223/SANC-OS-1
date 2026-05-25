import { Router } from "express";
import { db, productsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateProductBody, UpdateProductBody } from "@workspace/api-zod";

const router = Router();

router.get("/products", async (_req, res) => {
  const products = await db.select().from(productsTable).orderBy(desc(productsTable.createdAt));
  res.json(products.map(formatProduct));
});

router.post("/products", async (req, res) => {
  const body = CreateProductBody.parse(req.body);
  const [product] = await db
    .insert(productsTable)
    .values({
      ...body,
      costPrice20ml: String(body.costPrice20ml),
      costPrice30ml: String(body.costPrice30ml),
      costPrice50ml: String(body.costPrice50ml),
      sellingPrice20ml: String(body.sellingPrice20ml),
      sellingPrice30ml: String(body.sellingPrice30ml),
      sellingPrice50ml: String(body.sellingPrice50ml),
    })
    .returning();
  res.status(201).json(formatProduct(product));
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, id));
  if (!product) { res.status(404).json({ error: "Product not found" }); return; }
  res.json(formatProduct(product));
});

router.patch("/products/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const body = UpdateProductBody.parse(req.body);

  const updateData: Record<string, unknown> = {};
  if (body.name !== null && body.name !== undefined) updateData.name = body.name;
  if (body.category !== null && body.category !== undefined) updateData.category = body.category;
  if (body.description !== null && body.description !== undefined) updateData.description = body.description;
  if (body.costPrice20ml !== null && body.costPrice20ml !== undefined) updateData.costPrice20ml = String(body.costPrice20ml);
  if (body.costPrice30ml !== null && body.costPrice30ml !== undefined) updateData.costPrice30ml = String(body.costPrice30ml);
  if (body.costPrice50ml !== null && body.costPrice50ml !== undefined) updateData.costPrice50ml = String(body.costPrice50ml);
  if (body.sellingPrice20ml !== null && body.sellingPrice20ml !== undefined) updateData.sellingPrice20ml = String(body.sellingPrice20ml);
  if (body.sellingPrice30ml !== null && body.sellingPrice30ml !== undefined) updateData.sellingPrice30ml = String(body.sellingPrice30ml);
  if (body.sellingPrice50ml !== null && body.sellingPrice50ml !== undefined) updateData.sellingPrice50ml = String(body.sellingPrice50ml);
  if (body.isActive !== null && body.isActive !== undefined) updateData.isActive = body.isActive;

  const [product] = await db
    .update(productsTable)
    .set(updateData)
    .where(eq(productsTable.id, id))
    .returning();

  if (!product) { res.status(404).json({ error: "Product not found" }); return; }
  res.json(formatProduct(product));
});

router.delete("/products/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(productsTable).where(eq(productsTable.id, id));
  res.status(204).send();
});

function formatProduct(p: typeof productsTable.$inferSelect) {
  return {
    ...p,
    costPrice20ml: parseFloat(String(p.costPrice20ml)),
    costPrice30ml: parseFloat(String(p.costPrice30ml)),
    costPrice50ml: parseFloat(String(p.costPrice50ml)),
    sellingPrice20ml: parseFloat(String(p.sellingPrice20ml)),
    sellingPrice30ml: parseFloat(String(p.sellingPrice30ml)),
    sellingPrice50ml: parseFloat(String(p.sellingPrice50ml)),
    createdAt: p.createdAt.toISOString(),
  };
}

export default router;
