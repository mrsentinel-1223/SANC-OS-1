import { Router } from "express";
import { db, salesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router = Router();

function saleToInvoice(sale: typeof salesTable.$inferSelect) {
  return {
    id: sale.id,
    saleId: sale.id,
    invoiceNumber: sale.invoiceNumber ?? `SANC-INV-${sale.id}`,
    customerName: sale.customerName,
    contactNumber: sale.contactNumber,
    perfumeName: sale.perfumeName,
    bottleSize: sale.bottleSize,
    quantity: sale.quantity,
    sellingPrice: parseFloat(String(sale.sellingPrice)),
    discount: parseFloat(String(sale.discount)),
    finalAmount: parseFloat(String(sale.finalAmount)),
    paymentMode: sale.paymentMode,
    paymentStatus: sale.paymentStatus,
    orderNotes: sale.orderNotes ?? null,
    createdAt: sale.createdAt.toISOString(),
  };
}

router.get("/invoices", async (_req, res) => {
  const sales = await db.select().from(salesTable).orderBy(desc(salesTable.createdAt));
  res.json(sales.map(saleToInvoice));
});

router.get("/invoices/:saleId", async (req, res): Promise<void> => {
  const saleId = parseInt(req.params.saleId);
  const [sale] = await db.select().from(salesTable).where(eq(salesTable.id, saleId));
  if (!sale) { res.status(404).json({ error: "Invoice not found" }); return; }
  res.json(saleToInvoice(sale));
});

export default router;
