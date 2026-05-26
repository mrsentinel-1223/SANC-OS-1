import { Router } from "express";
import { db, salesTable, customersTable, inventoryBottlesTable, transactionsTable } from "@workspace/db";
import { eq, desc, and, gte, lte, sql, ilike } from "drizzle-orm";
import {
  CreateSaleBody,
  UpdateSaleBody,
  ListSalesQueryParams,
} from "@workspace/api-zod";

const router = Router();

function generateInvoiceNumber() {
  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const rand = Math.floor(Math.random() * 9000) + 1000;
  return `SANC-${year}${month}-${rand}`;
}

router.get("/sales", async (req, res) => {
  const parsed = ListSalesQueryParams.safeParse(req.query);
  const params = parsed.success ? parsed.data : {};

  const conditions = [];
  if (params.startDate) conditions.push(gte(salesTable.createdAt, new Date(params.startDate)));
  if (params.endDate) conditions.push(lte(salesTable.createdAt, new Date(params.endDate)));
  if (params.status) conditions.push(eq(salesTable.paymentStatus, params.status));
  if (params.customerId) conditions.push(eq(salesTable.customerId, Number(params.customerId)));

  const sales = await db
    .select()
    .from(salesTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(salesTable.createdAt));

  res.json(sales.map(formatSale));
});

router.post("/sales", async (req, res) => {
  const body = CreateSaleBody.parse(req.body);

  const invoiceNumber = generateInvoiceNumber();

  // Auto-create or resolve customer by name
  let resolvedCustomerId = body.customerId ?? null;
  if (!resolvedCustomerId && body.customerName) {
    const [existing] = await db
      .select({ id: customersTable.id })
      .from(customersTable)
      .where(ilike(customersTable.name, body.customerName));

    if (existing) {
      resolvedCustomerId = existing.id;
    } else {
      const [created] = await db
        .insert(customersTable)
        .values({ name: body.customerName, contactNumber: body.contactNumber ?? "" })
        .returning();
      resolvedCustomerId = created.id;
    }
  }

  const [sale] = await db
    .insert(salesTable)
    .values({
      ...body,
      customerId: resolvedCustomerId,
      contactNumber: body.contactNumber ?? "",
      sellingPrice: String(body.sellingPrice),
      discount: String(body.discount),
      finalAmount: String(body.finalAmount),
      invoiceNumber,
    })
    .returning();

  // Auto-deduct bottle inventory
  const bottleSize = body.bottleSize;
  await db
    .update(inventoryBottlesTable)
    .set({
      availableStock: sql`${inventoryBottlesTable.availableStock} - ${body.quantity}`,
      usedStock: sql`${inventoryBottlesTable.usedStock} + ${body.quantity}`,
      updatedAt: new Date(),
    })
    .where(eq(inventoryBottlesTable.bottleSize, bottleSize));

  // Update customer stats
  if (resolvedCustomerId) {
    await db
      .update(customersTable)
      .set({
        totalOrders: sql`${customersTable.totalOrders} + 1`,
        totalSpent: sql`${customersTable.totalSpent} + ${body.finalAmount}`,
      })
      .where(eq(customersTable.id, resolvedCustomerId));
  }

  // Record transaction if paid
  if (body.paymentStatus === "Paid") {
    await db.insert(transactionsTable).values({
      type: "income",
      amount: String(body.finalAmount),
      mode: body.paymentMode,
      description: `Sale: ${body.perfumeName} (${body.bottleSize}) to ${body.customerName}`,
      referenceId: sale.id,
    });
  }

  res.status(201).json(formatSale(sale));
});

router.get("/sales/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [sale] = await db.select().from(salesTable).where(eq(salesTable.id, id));
  if (!sale) { res.status(404).json({ error: "Sale not found" }); return; }
  res.json(formatSale(sale));
});

router.patch("/sales/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const body = UpdateSaleBody.parse(req.body);

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (body.customerName != null) updateData.customerName = body.customerName;
  if (body.contactNumber != null) updateData.contactNumber = body.contactNumber;
  if (body.perfumeName != null) updateData.perfumeName = body.perfumeName;
  if (body.bottleSize != null) updateData.bottleSize = body.bottleSize;
  if (body.quantity != null) updateData.quantity = body.quantity;
  if (body.sellingPrice != null) updateData.sellingPrice = String(body.sellingPrice);
  if (body.paymentStatus != null) updateData.paymentStatus = body.paymentStatus;
  if (body.paymentMode != null) updateData.paymentMode = body.paymentMode;
  if (body.orderNotes != null) updateData.orderNotes = body.orderNotes;
  if (body.discount != null) updateData.discount = String(body.discount);
  if (body.finalAmount != null) updateData.finalAmount = String(body.finalAmount);
  if (body.invoiceNumber != null) updateData.invoiceNumber = body.invoiceNumber;

  const [sale] = await db
    .update(salesTable)
    .set(updateData)
    .where(eq(salesTable.id, id))
    .returning();

  if (!sale) { res.status(404).json({ error: "Sale not found" }); return; }
  res.json(formatSale(sale));
});

router.delete("/sales/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(salesTable).where(eq(salesTable.id, id));
  res.status(204).send();
});

router.patch("/sales/:id/mark-paid", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [existing] = await db.select().from(salesTable).where(eq(salesTable.id, id));
  if (!existing) { res.status(404).json({ error: "Sale not found" }); return; }

  const [sale] = await db
    .update(salesTable)
    .set({ paymentStatus: "Paid", updatedAt: new Date() })
    .where(eq(salesTable.id, id))
    .returning();

  // Record transaction on mark-paid
  await db.insert(transactionsTable).values({
    type: "income",
    amount: String(existing.finalAmount),
    mode: existing.paymentMode,
    description: `Payment received: ${existing.perfumeName} from ${existing.customerName}`,
    referenceId: id,
  });

  res.json(formatSale(sale));
});

function formatSale(sale: typeof salesTable.$inferSelect) {
  return {
    ...sale,
    sellingPrice: parseFloat(String(sale.sellingPrice)),
    discount: parseFloat(String(sale.discount)),
    finalAmount: parseFloat(String(sale.finalAmount)),
    createdAt: sale.createdAt.toISOString(),
    updatedAt: sale.updatedAt?.toISOString() ?? null,
  };
}

export default router;
