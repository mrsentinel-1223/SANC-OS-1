import { PageTransition } from "@/components/page-transition";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useListSales, useListCustomers, useListProducts, useListOils, useListBottles, useListPackaging } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Download, Printer } from "lucide-react";

function toCSV(headers: string[], rows: (string | number | null | undefined)[][]): string {
  return [headers, ...rows]
    .map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\n");
}

function download(csv: string, filename: string) {
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const stamp = () => format(new Date(), "yyyyMMdd");

export default function Export() {
  const { data: sales } = useListSales();
  const { data: customers } = useListCustomers();
  const { data: products } = useListProducts();
  const { data: oils } = useListOils();
  const { data: bottles } = useListBottles();
  const { data: packaging } = useListPackaging();

  const exportSales = () => {
    if (!sales?.length) return;
    const csv = toCSV(
      ["Invoice", "Date", "Client", "Phone", "Perfume", "Size", "Qty", "Unit Price", "Discount", "Final Amount", "Mode", "Status", "Notes"],
      sales.map(s => [
        s.invoiceNumber ?? "",
        format(new Date(s.createdAt), "yyyy-MM-dd"),
        s.customerName, s.contactNumber ?? "",
        s.perfumeName, s.bottleSize, s.quantity,
        Number(s.sellingPrice).toFixed(2), Number(s.discount).toFixed(2), Number(s.finalAmount).toFixed(2),
        s.paymentMode, s.paymentStatus, s.orderNotes ?? "",
      ])
    );
    download(csv, `sanc-sales-${stamp()}.csv`);
  };

  const exportCustomers = () => {
    if (!customers?.length) return;
    const csv = toCSV(
      ["ID", "Name", "Phone", "Email", "Address", "Total Orders", "Total Spent", "Joined"],
      customers.map(c => [
        c.id, c.name, c.contactNumber ?? "", c.email ?? "", c.address ?? "",
        c.totalOrders ?? 0, Number(c.totalSpent ?? 0).toFixed(2),
        format(new Date(c.createdAt), "yyyy-MM-dd"),
      ])
    );
    download(csv, `sanc-customers-${stamp()}.csv`);
  };

  const exportProducts = () => {
    if (!products?.length) return;
    const csv = toCSV(
      ["ID", "Name", "Category", "Sell 20ml", "Sell 30ml", "Sell 50ml", "Cost 20ml", "Cost 30ml", "Cost 50ml", "Total Sold", "Active"],
      products.map(p => [
        p.id, p.name, p.category ?? "",
        p.sellingPrice20ml, p.sellingPrice30ml, p.sellingPrice50ml,
        p.costPrice20ml, p.costPrice30ml, p.costPrice50ml,
        p.totalSold ?? 0, p.isActive ? "Yes" : "No",
      ])
    );
    download(csv, `sanc-products-${stamp()}.csv`);
  };

  const exportOils = () => {
    if (!oils?.length) return;
    const csv = toCSV(
      ["ID", "Oil Name", "Supplier", "Cost/Unit", "Remaining Qty", "Unit", "Reorder Level", "Batch No."],
      oils.map(o => [o.id, o.oilName, o.supplier ?? "", o.costPrice, o.quantityRemaining, o.unit ?? "ml", o.reorderLevel, o.batchNumber ?? ""])
    );
    download(csv, `sanc-oils-${stamp()}.csv`);
  };

  const exportBottles = () => {
    if (!bottles?.length) return;
    const csv = toCSV(
      ["ID", "Size", "Available Stock", "Used Stock", "Bottle Cost", "Supplier", "Reorder Level"],
      bottles.map(b => [b.id, b.bottleSize, b.availableStock, b.usedStock, b.bottleCost, b.supplier ?? "", b.reorderLevel ?? 0])
    );
    download(csv, `sanc-bottles-${stamp()}.csv`);
  };

  const exportPackaging = () => {
    if (!packaging?.length) return;
    const csv = toCSV(
      ["ID", "Name", "Category", "Stock Qty", "Used Qty", "Cost/Unit", "Supplier", "Reorder Level"],
      packaging.map(p => [p.id, p.name, p.category, p.stockQuantity, p.usedQuantity, p.costPerUnit, p.supplier ?? "", p.reorderLevel])
    );
    download(csv, `sanc-packaging-${stamp()}.csv`);
  };

  const exports = [
    { label: "Sales Ledger", description: `${sales?.length ?? 0} records — invoice, date, client, perfume, amount, status`, count: sales?.length ?? 0, fn: exportSales },
    { label: "Customers", description: `${customers?.length ?? 0} clients — name, phone, total orders, lifetime spend`, count: customers?.length ?? 0, fn: exportCustomers },
    { label: "Products", description: `${products?.length ?? 0} perfumes — prices, cost, stock by size`, count: products?.length ?? 0, fn: exportProducts },
    { label: "Fragrance Oils", description: `${oils?.length ?? 0} oils — quantity, cost, reorder status`, count: oils?.length ?? 0, fn: exportOils },
    { label: "Bottles", description: `${bottles?.length ?? 0} sizes — stock, cost, usage`, count: bottles?.length ?? 0, fn: exportBottles },
    { label: "Packaging", description: `${packaging?.length ?? 0} items — boxes, potlis, bags stock`, count: packaging?.length ?? 0, fn: exportPackaging },
  ];

  return (
    <PageTransition className="p-4 md:p-8 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Export</h1>
        <p className="text-muted-foreground mt-1">Download your data as CSV files for Excel, Sheets, or accounting.</p>
      </div>

      <div className="space-y-3">
        {exports.map(({ label, description, count, fn }) => (
          <Card key={label} className="bg-card/50 backdrop-blur-sm border-border">
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <CardTitle className="text-base font-medium">{label}</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
              </div>
              <Button variant="outline" size="sm" disabled={count === 0} onClick={fn}>
                <Download className="mr-1.5 h-4 w-4" /> CSV
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="bg-card/50 backdrop-blur-sm border-border">
        <CardContent className="flex items-center justify-between p-4">
          <div>
            <CardTitle className="text-base font-medium">Print Report</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">Print the current page view as PDF using your browser's print dialog</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="mr-1.5 h-4 w-4" /> Print
          </Button>
        </CardContent>
      </Card>
    </PageTransition>
  );
}
