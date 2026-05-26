import { PageTransition } from "@/components/page-transition";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetDashboard, useGetSalesTrend, useGetTopProducts, useGetPaymentBreakdown, useGetLowStockAlerts, useGetTopCustomers } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from "recharts";
import { AlertTriangle } from "lucide-react";

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];
const fmt = (v: number) => `₹${v.toLocaleString("en-IN")}`;

export default function Dashboard() {
  const { data: dashboard, isLoading: loadingDashboard } = useGetDashboard();
  const { data: salesTrend, isLoading: loadingSalesTrend } = useGetSalesTrend({ days: 30 });
  const { data: topProducts, isLoading: loadingTopProducts } = useGetTopProducts();
  const { data: paymentBreakdown, isLoading: loadingPaymentBreakdown } = useGetPaymentBreakdown();
  const { data: lowStockAlerts } = useGetLowStockAlerts();
  const { data: topCustomers } = useGetTopCustomers();

  const stats = [
    { title: "Today Revenue", value: dashboard?.todayRevenue, render: (v: number) => fmt(v) },
    { title: "Monthly Revenue", value: dashboard?.monthlyRevenue, render: (v: number) => fmt(v) },
    { title: "Orders Today", value: dashboard?.ordersToday, render: (v: number) => String(v) },
    { title: "Pending & Partial", value: dashboard?.pendingPayments, render: (v: number) => fmt(v) },
    { title: "Cash Balance", value: dashboard?.cashBalance, render: (v: number) => fmt(v) },
    { title: "Bank Balance", value: dashboard?.bankBalance, render: (v: number) => fmt(v) },
  ];

  return (
    <PageTransition className="p-4 md:p-8 max-w-[1600px] mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
        <p className="text-muted-foreground mt-1">Your brand performance.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {stats.map((stat, i) => (
          <Card key={i} className="bg-card/50 backdrop-blur-sm border-border">
            <CardHeader className="pb-1 pt-4 px-4">
              <CardTitle className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider leading-tight">{stat.title}</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              {loadingDashboard ? <Skeleton className="h-7 w-16" /> : (
                <div className="text-xl font-mono text-foreground font-medium">
                  {stat.value != null ? stat.render(stat.value) : "—"}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Partial Payments Alert */}
      {!loadingDashboard && (dashboard?.partialCount ?? 0) > 0 && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-lg border border-blue-500/30 bg-blue-500/5">
          <AlertTriangle className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
          <div className="text-sm">
            <span className="font-medium text-blue-400">Partial payments outstanding:</span>
            <span className="text-muted-foreground ml-1.5">
              {dashboard?.partialCount} order{(dashboard?.partialCount ?? 0) > 1 ? "s" : ""} totalling{" "}
              <span className="font-mono text-blue-400">{fmt(dashboard?.partialAmount ?? 0)}</span> still unpaid in full.
            </span>
          </div>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 bg-card/50 backdrop-blur-sm border-border">
          <CardHeader><CardTitle>Sales Trend — 30 Days</CardTitle></CardHeader>
          <CardContent className="h-[280px]">
            {loadingSalesTrend ? <Skeleton className="w-full h-full" /> :
            salesTrend && salesTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesTrend}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))' }} formatter={(v: number) => [fmt(v), "Revenue"]} />
                  <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">No sales data yet.</div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border">
          <CardHeader><CardTitle>Top Products</CardTitle></CardHeader>
          <CardContent>
            {loadingTopProducts ? (
              <div className="space-y-3">{[1,2,3,4].map(i => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : topProducts && topProducts.length > 0 ? (
              <div className="space-y-3">
                {topProducts.slice(0, 6).map((p, i) => (
                  <div key={i} className="flex justify-between items-center">
                    <div>
                      <div className="font-medium text-sm leading-tight">{p.productName}</div>
                      <div className="text-xs text-muted-foreground">{p.totalSold} units</div>
                    </div>
                    <div className="font-mono text-sm">{fmt(p.totalRevenue)}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground text-center py-8">No data yet.</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Payment Breakdown */}
        <Card className="bg-card/50 backdrop-blur-sm border-border">
          <CardHeader><CardTitle>Payment Breakdown</CardTitle></CardHeader>
          <CardContent>
            {loadingPaymentBreakdown ? <Skeleton className="h-40 w-full" /> :
            paymentBreakdown && paymentBreakdown.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={paymentBreakdown} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="hsl(var(--border))" />
                  <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                  <YAxis type="category" dataKey="mode" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} width={70} />
                  <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))' }} formatter={(v: number) => [fmt(v), ""]} />
                  <Bar dataKey="total" radius={[0, 4, 4, 0]}>
                    {paymentBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-sm text-muted-foreground text-center py-8">No data yet.</div>
            )}
          </CardContent>
        </Card>

        {/* Top Customers */}
        <Card className="bg-card/50 backdrop-blur-sm border-border">
          <CardHeader><CardTitle>Top Clients</CardTitle></CardHeader>
          <CardContent>
            {topCustomers && topCustomers.length > 0 ? (
              <div className="space-y-3">
                {topCustomers.slice(0, 5).map((c, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-xs font-medium text-muted-foreground shrink-0">
                        {c.customerName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-sm font-medium leading-tight">{c.customerName}</div>
                        <div className="text-xs text-muted-foreground">{c.totalOrders} orders</div>
                      </div>
                    </div>
                    <div className="font-mono text-sm">{fmt(c.totalSpent)}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground text-center py-8">No customers yet.</div>
            )}
          </CardContent>
        </Card>

        {/* Low Stock */}
        <Card className="bg-card/50 backdrop-blur-sm border-border">
          <CardHeader><CardTitle className="flex items-center gap-2">
            Low Stock Alerts
            {(() => {
              const total = (lowStockAlerts?.oils?.length ?? 0) + (lowStockAlerts?.bottles?.length ?? 0);
              return total > 0 ? (
                <span className="h-5 w-5 rounded-full bg-amber-500/20 text-amber-500 text-[11px] font-bold flex items-center justify-center">{total}</span>
              ) : null;
            })()}
          </CardTitle></CardHeader>
          <CardContent>
            {(() => {
              const lowOils = lowStockAlerts?.oils ?? [];
              const lowBottles = lowStockAlerts?.bottles ?? [];
              const total = lowOils.length + lowBottles.length;
              if (total === 0) return <div className="text-sm text-emerald-500 text-center py-8">All stocks healthy ✓</div>;
              return (
                <div className="space-y-2">
                  {lowOils.slice(0, 3).map((oil, i) => (
                    <div key={`o${i}`} className="flex items-center justify-between">
                      <div className="text-sm font-medium">{oil.oilName}</div>
                      <div className="text-xs text-amber-500 font-medium">{oil.quantityRemaining} {oil.unit} left</div>
                    </div>
                  ))}
                  {lowBottles.slice(0, 3).map((b, i) => (
                    <div key={`b${i}`} className="flex items-center justify-between">
                      <div className="text-sm font-medium">{b.bottleSize} bottle</div>
                      <div className="text-xs text-amber-500 font-medium">{b.availableStock} left</div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}
