import { PageTransition } from "@/components/page-transition";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useGetDashboard, useGetSalesTrend, useGetTopProducts, useGetPaymentBreakdown, useGetBottlePerformance, useGetLowStockAlerts, useGetTopCustomers } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from "recharts";

const COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

export default function Dashboard() {
  const { data: dashboard, isLoading: loadingDashboard } = useGetDashboard();
  const { data: salesTrend, isLoading: loadingSalesTrend } = useGetSalesTrend({ days: 30 });
  const { data: topProducts, isLoading: loadingTopProducts } = useGetTopProducts();
  const { data: paymentBreakdown, isLoading: loadingPaymentBreakdown } = useGetPaymentBreakdown();
  const { data: bottlePerformance, isLoading: loadingBottlePerformance } = useGetBottlePerformance();
  const { data: lowStockAlerts, isLoading: loadingLowStockAlerts } = useGetLowStockAlerts();
  const { data: topCustomers, isLoading: loadingTopCustomers } = useGetTopCustomers();

  return (
    <PageTransition className="p-6 md:p-10 max-w-[1600px] mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
        <p className="text-muted-foreground mt-2">Your brand performance today.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { title: "Today Revenue", value: dashboard?.todayRevenue, format: (v: number) => `$${v.toLocaleString()}` },
          { title: "Monthly Revenue", value: dashboard?.monthlyRevenue, format: (v: number) => `$${v.toLocaleString()}` },
          { title: "Orders Today", value: dashboard?.ordersToday, format: (v: number) => v },
          { title: "Pending", value: dashboard?.pendingPayments, format: (v: number) => `$${v.toLocaleString()}` },
          { title: "Cash Balance", value: dashboard?.cashBalance, format: (v: number) => `$${v.toLocaleString()}` },
          { title: "Bank Balance", value: dashboard?.bankBalance, format: (v: number) => `$${v.toLocaleString()}` },
        ].map((stat, i) => (
          <Card key={i} className="bg-card/50 backdrop-blur-sm border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{stat.title}</CardTitle>
            </CardHeader>
            <CardContent>
              {loadingDashboard ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                <div className="text-2xl font-mono text-foreground font-medium">
                  {stat.value != null ? stat.format(stat.value) : "-"}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 bg-card/50 backdrop-blur-sm border-border">
          <CardHeader>
            <CardTitle>Sales Trend</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            {loadingSalesTrend ? (
              <Skeleton className="w-full h-full" />
            ) : salesTrend && salesTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesTrend}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))' }}
                    itemStyle={{ color: 'hsl(var(--foreground))' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" fillOpacity={1} fill="url(#colorRevenue)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">No data available</div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur-sm border-border">
          <CardHeader>
            <CardTitle>Top Products</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingTopProducts ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : topProducts && topProducts.length > 0 ? (
              <div className="space-y-4">
                {topProducts.slice(0, 5).map((product, i) => (
                  <div key={i} className="flex justify-between items-center">
                    <div>
                      <div className="font-medium text-sm">{product.productName}</div>
                      <div className="text-xs text-muted-foreground">{product.totalSold} units sold</div>
                    </div>
                    <div className="font-mono text-sm">${product.totalRevenue.toLocaleString()}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">No data available</div>
            )}
          </CardContent>
        </Card>
      </div>

    </PageTransition>
  );
}
