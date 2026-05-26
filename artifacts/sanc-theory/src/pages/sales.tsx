import { useState } from "react";
import { PageTransition } from "@/components/page-transition";
import { useListSales, useMarkSalePaid, useDeleteSale, useUpdateSale, getListSalesQueryKey } from "@workspace/api-client-react";
import type { Sale } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { format } from "date-fns";
import { Link } from "wouter";
import { Plus, CheckCircle2, Trash2, Pencil, Download } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

type EditForm = {
  invoiceNumber: string;
  customerName: string;
  contactNumber: string;
  perfumeName: string;
  bottleSize: string;
  quantity: string;
  sellingPrice: string;
  discount: string;
  finalAmount: string;
  paymentMode: string;
  paymentStatus: string;
  orderNotes: string;
};

const statusColors: Record<string, string> = {
  Paid: "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20",
  Pending: "bg-amber-500/10 text-amber-500 hover:bg-amber-500/20",
  Partial: "bg-blue-500/10 text-blue-400 hover:bg-blue-500/20",
};

function exportCSV(sales: Sale[]) {
  const headers = ["Invoice", "Date", "Client", "Phone", "Perfume", "Size", "Qty", "Unit Price", "Discount", "Final Amount", "Mode", "Status", "Notes"];
  const rows = sales.map(s => [
    s.invoiceNumber ?? "",
    format(new Date(s.createdAt), "yyyy-MM-dd"),
    s.customerName,
    s.contactNumber ?? "",
    s.perfumeName,
    s.bottleSize,
    s.quantity,
    Number(s.sellingPrice).toFixed(2),
    Number(s.discount).toFixed(2),
    Number(s.finalAmount).toFixed(2),
    s.paymentMode,
    s.paymentStatus,
    s.orderNotes ?? "",
  ]);
  const csv = [headers, ...rows].map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `sanc-sales-${format(new Date(), "yyyyMMdd")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Sales() {
  const { data: sales, isLoading } = useListSales();
  const markPaid = useMarkSalePaid();
  const deleteSale = useDeleteSale();
  const updateSale = useUpdateSale();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteSaleRef, setDeleteSaleRef] = useState("");
  const [editSale, setEditSale] = useState<Sale | null>(null);
  const [editForm, setEditForm] = useState<EditForm | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListSalesQueryKey() });

  const handleMarkPaid = (id: number) => {
    markPaid.mutate({ id }, { onSuccess: () => { toast({ title: "Sale marked as paid" }); invalidate(); } });
  };

  const handleDelete = () => {
    if (!deleteId) return;
    deleteSale.mutate({ id: deleteId }, { onSuccess: () => { toast({ title: "Sale deleted" }); invalidate(); setDeleteId(null); } });
  };

  const openEdit = (sale: Sale) => {
    setEditSale(sale);
    setEditForm({
      invoiceNumber: sale.invoiceNumber ?? "",
      customerName: sale.customerName,
      contactNumber: sale.contactNumber ?? "",
      perfumeName: sale.perfumeName,
      bottleSize: sale.bottleSize,
      quantity: String(sale.quantity),
      sellingPrice: String(sale.sellingPrice),
      discount: String(sale.discount),
      finalAmount: String(sale.finalAmount),
      paymentMode: sale.paymentMode,
      paymentStatus: sale.paymentStatus,
      orderNotes: sale.orderNotes ?? "",
    });
  };

  const handleUpdate = () => {
    if (!editSale || !editForm) return;
    const qty = parseInt(editForm.quantity) || editSale.quantity;
    const sp = parseFloat(editForm.sellingPrice) || editSale.sellingPrice;
    const disc = parseFloat(editForm.discount);
    const fa = parseFloat(editForm.finalAmount) || (sp * qty - (isNaN(disc) ? 0 : disc));

    updateSale.mutate({
      id: editSale.id,
      data: {
        invoiceNumber: editForm.invoiceNumber || null,
        customerName: editForm.customerName || null,
        contactNumber: editForm.contactNumber || null,
        perfumeName: editForm.perfumeName || null,
        bottleSize: editForm.bottleSize || null,
        quantity: qty,
        sellingPrice: sp,
        discount: isNaN(disc) ? null : disc,
        finalAmount: fa,
        paymentMode: editForm.paymentMode || null,
        paymentStatus: editForm.paymentStatus || null,
        orderNotes: editForm.orderNotes || null,
      }
    }, {
      onSuccess: () => { toast({ title: "Sale updated" }); invalidate(); setEditSale(null); },
      onError: (e) => toast({ title: "Error", description: String(e), variant: "destructive" }),
    });
  };

  const ef = (key: keyof EditForm, label: string, type = "text", placeholder = "") => editForm && (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input type={type} value={editForm[key]} placeholder={placeholder}
        onChange={e => setEditForm(f => f ? { ...f, [key]: e.target.value } : f)} />
    </div>
  );

  return (
    <PageTransition className="p-4 md:p-8 max-w-[1600px] mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Sales Ledger</h1>
          <p className="text-muted-foreground mt-1">All recorded transactions.</p>
        </div>
        <div className="flex gap-2">
          {sales && sales.length > 0 && (
            <Button variant="outline" size="sm" onClick={() => exportCSV(sales)}>
              <Download className="mr-1.5 h-4 w-4" /> Export CSV
            </Button>
          )}
          <Button asChild>
            <Link href="/sales/new"><Plus className="mr-2 h-4 w-4" /> Record Sale</Link>
          </Button>
        </div>
      </div>

      <div className="border border-border rounded-md bg-card/50 backdrop-blur-sm overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead>Invoice</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Client</TableHead>
              <TableHead>Perfume</TableHead>
              <TableHead>Size</TableHead>
              <TableHead>Qty</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Mode</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [1, 2, 3, 4].map(i => (
                <TableRow key={i} className="border-border">
                  {Array(10).fill(0).map((_, j) => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}
                </TableRow>
              ))
            ) : sales?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="h-24 text-center text-muted-foreground">
                  No sales recorded yet.{" "}
                  <Link href="/sales/new" className="underline">Record your first sale</Link>
                </TableCell>
              </TableRow>
            ) : (
              sales?.map((sale) => (
                <TableRow key={sale.id} className="border-border group">
                  <TableCell className="text-muted-foreground text-xs font-mono">{sale.invoiceNumber ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground text-sm whitespace-nowrap">{format(new Date(sale.createdAt), 'dd MMM yy')}</TableCell>
                  <TableCell className="font-medium whitespace-nowrap">{sale.customerName}</TableCell>
                  <TableCell className="whitespace-nowrap">{sale.perfumeName}</TableCell>
                  <TableCell className="text-muted-foreground">{sale.bottleSize}</TableCell>
                  <TableCell className="text-muted-foreground">{sale.quantity}</TableCell>
                  <TableCell className="font-mono whitespace-nowrap">₹{Number(sale.finalAmount).toLocaleString("en-IN")}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{sale.paymentMode}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={statusColors[sale.paymentStatus] ?? "bg-muted/30"}>
                      {sale.paymentStatus}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {sale.paymentStatus !== 'Paid' && (
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Mark Paid"
                          onClick={() => handleMarkPaid(sale.id)}>
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Edit"
                        onClick={() => openEdit(sale)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => { setDeleteId(sale.id); setDeleteSaleRef(`${sale.perfumeName} — ${sale.customerName}`); }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Edit Sale Dialog */}
      <Dialog open={editSale !== null} onOpenChange={open => !open && setEditSale(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Edit Sale</DialogTitle></DialogHeader>
          {editForm && (
            <div className="space-y-4 py-2 max-h-[70vh] overflow-y-auto pr-1">
              {ef("invoiceNumber", "Invoice Number", "text", "SANC-YYMM-0001")}
              <div className="grid grid-cols-2 gap-4">
                {ef("customerName", "Client Name")}
                {ef("contactNumber", "Phone Number")}
              </div>
              <div className="grid grid-cols-2 gap-4">
                {ef("perfumeName", "Perfume Name")}
                <div className="space-y-1.5">
                  <Label>Bottle Size</Label>
                  <Select value={editForm.bottleSize}
                    onValueChange={v => setEditForm(f => f ? { ...f, bottleSize: v } : f)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="20ml">20ml</SelectItem>
                      <SelectItem value="30ml">30ml</SelectItem>
                      <SelectItem value="50ml">50ml</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                {ef("quantity", "Quantity", "number")}
                {ef("discount", "Discount (₹)", "number")}
                {ef("finalAmount", "Final Amount (₹)", "number")}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Payment Mode</Label>
                  <Select value={editForm.paymentMode}
                    onValueChange={v => setEditForm(f => f ? { ...f, paymentMode: v } : f)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Cash">Cash</SelectItem>
                      <SelectItem value="UPI">UPI</SelectItem>
                      <SelectItem value="Card">Card</SelectItem>
                      <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Payment Status</Label>
                  <Select value={editForm.paymentStatus}
                    onValueChange={v => setEditForm(f => f ? { ...f, paymentStatus: v } : f)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Paid">Paid</SelectItem>
                      <SelectItem value="Partial">Partial</SelectItem>
                      <SelectItem value="Pending">Pending</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Notes</Label>
                <Textarea value={editForm.orderNotes} rows={2} placeholder="Optional..."
                  onChange={e => setEditForm(f => f ? { ...f, orderNotes: e.target.value } : f)} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditSale(null)}>Cancel</Button>
            <Button onClick={handleUpdate} disabled={updateSale.isPending}>
              {updateSale.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={deleteId !== null} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this sale?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-medium text-foreground">{deleteSaleRef}</span>
              <br />
              Permanent removal. Bottle inventory will not be auto-restored.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete Sale
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageTransition>
  );
}
