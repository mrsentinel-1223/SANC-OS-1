import { Router } from "express";
import { db, salesTable, customersTable, productsTable, inventoryOilsTable, inventoryBottlesTable, transactionsTable } from "@workspace/db";
import { desc, sum, count, sql } from "drizzle-orm";
import { GetSalesTrendQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/analytics/dashboard", async (_req, res) => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

  const [todayResult] = await db
    .select({ total: sum(salesTable.finalAmount), cnt: count(salesTable.id) })
    .from(salesTable)
    .where(sql`${salesTable.paymentStatus} = 'Paid' AND ${salesTable.createdAt} >= ${todayStart}`);

  const [monthResult] = await db
    .select({ total: sum(salesTable.finalAmount) })
    .from(salesTable)
    .where(sql`${salesTable.paymentStatus} = 'Paid' AND ${salesTable.createdAt} >= ${monthStart}`);

  const [lastMonthResult] = await db
    .select({ total: sum(salesTable.finalAmount) })
    .from(salesTable)
    .where(
      sql`${salesTable.paymentStatus} = 'Paid' AND ${salesTable.createdAt} >= ${lastMonthStart} AND ${salesTable.createdAt} <= ${lastMonthEnd}`
    );

  const [pendingResult] = await db
    .select({ total: sum(salesTable.finalAmount), cnt: count(salesTable.id) })
    .from(salesTable)
    .where(sql`${salesTable.paymentStatus} IN ('Pending', 'Partial')`);

  const [partialResult] = await db
    .select({ total: sum(salesTable.finalAmount), cnt: count(salesTable.id) })
    .from(salesTable)
    .where(sql`${salesTable.paymentStatus} = 'Partial'`);

  const [customerCount] = await db.select({ cnt: count(customersTable.id) }).from(customersTable);
  const [productCount] = await db.select({ cnt: count(productsTable.id) }).from(productsTable);

  const oils = await db.select().from(inventoryOilsTable);
  const bottles = await db.select().from(inventoryBottlesTable);

  const inventoryValue =
    oils.reduce((s, o) => s + parseFloat(String(o.costPrice)) * parseFloat(String(o.quantityRemaining)), 0) +
    bottles.reduce((s, b) => s + parseFloat(String(b.bottleCost)) * b.availableStock, 0);

  const monthlyRevenue = parseFloat(String(monthResult?.total) || "0");
  const lastMonthRevenue = parseFloat(String(lastMonthResult?.total) || "0");
  const revenueGrowth = lastMonthRevenue > 0 ? ((monthlyRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 : 0;

  const [cashRows] = await db
    .select({ total: sum(transactionsTable.amount) })
    .from(transactionsTable)
    .where(sql`${transactionsTable.type} = 'income' AND ${transactionsTable.mode} = 'Cash'`);

  const [bankRows] = await db
    .select({ total: sum(transactionsTable.amount) })
    .from(transactionsTable)
    .where(sql`${transactionsTable.type} = 'income' AND ${transactionsTable.mode} IN ('UPI', 'Bank Transfer', 'Card')`);

  res.json({
    todayRevenue: parseFloat(String(todayResult?.total) || "0"),
    monthlyRevenue,
    pendingPayments: parseFloat(String(pendingResult?.total) || "0"),
    partialAmount: parseFloat(String(partialResult?.total) || "0"),
    partialCount: Number(partialResult?.cnt ?? 0),
    ordersToday: Number(todayResult?.cnt ?? 0),
    inventoryValue: Math.round(inventoryValue * 100) / 100,
    profitEstimate: Math.round(monthlyRevenue * 0.4 * 100) / 100,
    totalCustomers: Number(customerCount?.cnt ?? 0),
    totalProducts: Number(productCount?.cnt ?? 0),
    cashBalance: parseFloat(String(cashRows?.total) || "0"),
    bankBalance: parseFloat(String(bankRows?.total) || "0"),
    revenueGrowth: Math.round(revenueGrowth * 10) / 10,
  });
});

router.get("/analytics/sales-trend", async (req, res) => {
  const parsed = GetSalesTrendQueryParams.safeParse(req.query);
  const days = (parsed.success && parsed.data.days) ? Number(parsed.data.days) : 30;

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const sales = await db
    .select()
    .from(salesTable)
    .where(sql`${salesTable.paymentStatus} = 'Paid' AND ${salesTable.createdAt} >= ${startDate}`)
    .orderBy(salesTable.createdAt);

  const byDate: Record<string, { revenue: number; orders: number }> = {};
  for (const sale of sales) {
    const d = sale.createdAt.toISOString().split("T")[0];
    if (!byDate[d]) byDate[d] = { revenue: 0, orders: 0 };
    byDate[d].revenue += parseFloat(String(sale.finalAmount));
    byDate[d].orders += 1;
  }

  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    result.push({ date: key, revenue: byDate[key]?.revenue ?? 0, orders: byDate[key]?.orders ?? 0 });
  }

  res.json(result);
});

router.get("/analytics/top-products", async (_req, res) => {
  const sales = await db.select().from(salesTable).where(sql`${salesTable.paymentStatus} = 'Paid'`);

  const byProduct: Record<string, { totalSold: number; totalRevenue: number }> = {};
  let grandTotal = 0;
  for (const sale of sales) {
    const name = sale.perfumeName;
    if (!byProduct[name]) byProduct[name] = { totalSold: 0, totalRevenue: 0 };
    byProduct[name].totalSold += sale.quantity;
    byProduct[name].totalRevenue += parseFloat(String(sale.finalAmount));
    grandTotal += parseFloat(String(sale.finalAmount));
  }

  const result = Object.entries(byProduct)
    .map(([productName, stats]) => ({
      productName,
      totalSold: stats.totalSold,
      totalRevenue: Math.round(stats.totalRevenue * 100) / 100,
      percentage: grandTotal > 0 ? Math.round((stats.totalRevenue / grandTotal) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .slice(0, 10);

  res.json(result);
});

router.get("/analytics/payment-breakdown", async (_req, res) => {
  const sales = await db.select().from(salesTable).where(sql`${salesTable.paymentStatus} = 'Paid'`);

  const byMode: Record<string, { amount: number; count: number }> = {};
  let grandTotal = 0;
  for (const sale of sales) {
    const mode = sale.paymentMode;
    if (!byMode[mode]) byMode[mode] = { amount: 0, count: 0 };
    byMode[mode].amount += parseFloat(String(sale.finalAmount));
    byMode[mode].count += 1;
    grandTotal += parseFloat(String(sale.finalAmount));
  }

  const result = Object.entries(byMode).map(([mode, stats]) => ({
    mode,
    amount: Math.round(stats.amount * 100) / 100,
    count: stats.count,
    percentage: grandTotal > 0 ? Math.round((stats.amount / grandTotal) * 1000) / 10 : 0,
  }));

  res.json(result);
});

router.get("/analytics/top-customers", async (_req, res) => {
  const customers = await db.select().from(customersTable).orderBy(desc(customersTable.totalSpent)).limit(10);
  res.json(customers.map(c => ({
    customerId: c.id,
    customerName: c.name,
    contactNumber: c.contactNumber,
    totalOrders: c.totalOrders,
    totalSpent: parseFloat(String(c.totalSpent)),
  })));
});

router.get("/analytics/bottle-performance", async (_req, res) => {
  const sales = await db.select().from(salesTable).where(sql`${salesTable.paymentStatus} = 'Paid'`);

  const bySize: Record<string, { totalSold: number; totalRevenue: number }> = {};
  let grandTotal = 0;
  for (const sale of sales) {
    const size = sale.bottleSize;
    if (!bySize[size]) bySize[size] = { totalSold: 0, totalRevenue: 0 };
    bySize[size].totalSold += sale.quantity;
    bySize[size].totalRevenue += parseFloat(String(sale.finalAmount));
    grandTotal += parseFloat(String(sale.finalAmount));
  }

  const result = Object.entries(bySize).map(([bottleSize, stats]) => ({
    bottleSize,
    totalSold: stats.totalSold,
    totalRevenue: Math.round(stats.totalRevenue * 100) / 100,
    percentage: grandTotal > 0 ? Math.round((stats.totalRevenue / grandTotal) * 1000) / 10 : 0,
  }));

  res.json(result);
});

router.get("/analytics/low-stock", async (_req, res) => {
  const oils = await db.select().from(inventoryOilsTable);
  const bottles = await db.select().from(inventoryBottlesTable);

  const lowOils = oils
    .filter(o => parseFloat(String(o.quantityRemaining)) <= parseFloat(String(o.reorderLevel)))
    .map(o => ({
      ...o,
      costPrice: parseFloat(String(o.costPrice)),
      quantityRemaining: parseFloat(String(o.quantityRemaining)),
      quantityUsed: parseFloat(String(o.quantityUsed)),
      reorderLevel: parseFloat(String(o.reorderLevel)),
      updatedAt: o.updatedAt.toISOString(),
    }));

  const lowBottles = bottles
    .filter(b => b.availableStock <= b.reorderLevel)
    .map(b => ({
      ...b,
      bottleCost: parseFloat(String(b.bottleCost)),
      updatedAt: b.updatedAt.toISOString(),
    }));

  res.json({ oils: lowOils, bottles: lowBottles });
});

export default router;
