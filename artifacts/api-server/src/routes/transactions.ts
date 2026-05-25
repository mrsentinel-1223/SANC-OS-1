import { Router } from "express";
import { db, transactionsTable, salesTable } from "@workspace/db";
import { eq, desc, sum, sql } from "drizzle-orm";
import { CreateTransactionBody, ListTransactionsQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/transactions", async (req, res) => {
  const parsed = ListTransactionsQueryParams.safeParse(req.query);
  const params = parsed.success ? parsed.data : {};

  let query = db.select().from(transactionsTable).$dynamic();
  if (params.type) {
    query = query.where(eq(transactionsTable.mode, params.type));
  }

  const txns = await query.orderBy(desc(transactionsTable.createdAt));
  res.json(txns.map(formatTransaction));
});

router.post("/transactions", async (req, res) => {
  const body = CreateTransactionBody.parse(req.body);
  const [txn] = await db
    .insert(transactionsTable)
    .values({
      ...body,
      amount: String(body.amount),
    })
    .returning();
  res.status(201).json(formatTransaction(txn));
});

router.delete("/transactions/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [deleted] = await db.delete(transactionsTable).where(eq(transactionsTable.id, id)).returning();
  if (!deleted) { res.status(404).json({ error: "Transaction not found" }); return; }
  res.status(204).end();
});

router.get("/transactions/balance", async (_req, res) => {
  // Sum income by payment mode
  const incomeRows = await db
    .select({
      mode: transactionsTable.mode,
      total: sum(transactionsTable.amount),
    })
    .from(transactionsTable)
    .where(eq(transactionsTable.type, "income"))
    .groupBy(transactionsTable.mode);

  const expenseRows = await db
    .select({
      mode: transactionsTable.mode,
      total: sum(transactionsTable.amount),
    })
    .from(transactionsTable)
    .where(eq(transactionsTable.type, "expense"))
    .groupBy(transactionsTable.mode);

  const incomeByMode: Record<string, number> = {};
  for (const row of incomeRows) {
    incomeByMode[row.mode] = parseFloat(String(row.total) || "0");
  }

  const expenseByMode: Record<string, number> = {};
  for (const row of expenseRows) {
    expenseByMode[row.mode] = parseFloat(String(row.total) || "0");
  }

  const cashModes = ["Cash"];
  const bankModes = ["UPI", "Bank Transfer", "Card"];

  const cashIncome = cashModes.reduce((s, m) => s + (incomeByMode[m] ?? 0), 0);
  const cashExpense = cashModes.reduce((s, m) => s + (expenseByMode[m] ?? 0), 0);
  const bankIncome = bankModes.reduce((s, m) => s + (incomeByMode[m] ?? 0), 0);
  const bankExpense = bankModes.reduce((s, m) => s + (expenseByMode[m] ?? 0), 0);

  const cashBalance = cashIncome - cashExpense;
  const bankBalance = bankIncome - bankExpense;

  // Pending receivables = sum of pending/partial sales finalAmount
  const pendingResult = await db
    .select({ total: sum(salesTable.finalAmount) })
    .from(salesTable)
    .where(sql`${salesTable.paymentStatus} IN ('Pending', 'Partial')`);

  const pendingReceivables = parseFloat(String(pendingResult[0]?.total) || "0");

  res.json({
    cashBalance,
    bankBalance,
    totalBalance: cashBalance + bankBalance,
    pendingReceivables,
  });
});

function formatTransaction(t: typeof transactionsTable.$inferSelect) {
  return {
    ...t,
    amount: parseFloat(String(t.amount)),
    createdAt: t.createdAt.toISOString(),
  };
}

export default router;
