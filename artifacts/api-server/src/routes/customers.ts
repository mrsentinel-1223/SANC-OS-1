import { Router } from "express";
import { db, customersTable, salesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { CreateCustomerBody, UpdateCustomerBody } from "@workspace/api-zod";

const router = Router();

router.get("/customers", async (_req, res) => {
  const customers = await db.select().from(customersTable).orderBy(desc(customersTable.createdAt));
  res.json(customers.map(formatCustomer));
});

router.post("/customers", async (req, res) => {
  const body = CreateCustomerBody.parse(req.body);
  const [customer] = await db.insert(customersTable).values({
    ...body,
    contactNumber: body.contactNumber ?? "",
  }).returning();
  res.status(201).json(formatCustomer(customer));
});

router.get("/customers/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, id));
  if (!customer) { res.status(404).json({ error: "Customer not found" }); return; }
  res.json(formatCustomer(customer));
});

router.patch("/customers/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const body = UpdateCustomerBody.parse(req.body);

  const updateData: Record<string, unknown> = {};
  if (body.name !== null && body.name !== undefined) updateData.name = body.name;
  if (body.contactNumber !== null && body.contactNumber !== undefined) updateData.contactNumber = body.contactNumber;
  if (body.email !== null && body.email !== undefined) updateData.email = body.email;
  if (body.address !== null && body.address !== undefined) updateData.address = body.address;

  const [customer] = await db
    .update(customersTable)
    .set(updateData)
    .where(eq(customersTable.id, id))
    .returning();

  if (!customer) { res.status(404).json({ error: "Customer not found" }); return; }
  res.json(formatCustomer(customer));
});

router.delete("/customers/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [deleted] = await db.delete(customersTable).where(eq(customersTable.id, id)).returning();
  if (!deleted) { res.status(404).json({ error: "Customer not found" }); return; }
  res.status(204).end();
});

router.get("/customers/:id/sales", async (req, res) => {
  const id = parseInt(req.params.id);
  const sales = await db
    .select()
    .from(salesTable)
    .where(eq(salesTable.customerId, id))
    .orderBy(desc(salesTable.createdAt));

  res.json(sales.map((s) => ({
    ...s,
    sellingPrice: parseFloat(String(s.sellingPrice)),
    discount: parseFloat(String(s.discount)),
    finalAmount: parseFloat(String(s.finalAmount)),
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt?.toISOString() ?? null,
  })));
});

function formatCustomer(c: typeof customersTable.$inferSelect) {
  return {
    ...c,
    totalSpent: parseFloat(String(c.totalSpent)),
    createdAt: c.createdAt.toISOString(),
  };
}

export default router;
