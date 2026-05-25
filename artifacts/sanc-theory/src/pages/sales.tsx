import { useState } from "react";
import { PageTransition } from "@/components/page-transition";
import { useListSales, useMarkSalePaid, useDeleteSale, getListSalesQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { format } from "date-fns";
import { Link } from "wouter";
import { Plus, CheckCircle2, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function Sales() {
  const { data: sales, isLoading } = useListSales();
  const markPaid = useMarkSalePaid();
  const deleteSale = useDeleteSale();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteSaleRef, setDeleteSaleRef] = useState("");

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListSalesQueryKey() });

  const handleMarkPaid = (id: number) => {
    markPaid.mutate({ id }, {
      onSuccess: () => { toast({ title: "Sale marked as paid" }); invalidate(); },
    });
  };

  const handleDelete = () => {
    if (!deleteId) return;
    deleteSale.mutate({ id: deleteId }, {
      onSuccess: () => { toast({ title: "Sale deleted" }); invalidate(); setDeleteId(null); },
    });
  };

  return (
    <PageTransition className="p-6 md:p-10 max-w-[1600px] mx-auto space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Sales Ledger</h1>
          <p className="text-muted-foreground mt-2">All recorded transactions.</p>
        </div>
        <Button asChild>
          <Link href="/sales/new">
            <Plus className="mr-2 h-4 w-4" /> Record Sale
          </Link>
        </Button>
      </div>

      <div className="border border-border rounded-md bg-card/50 backdrop-blur-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead>Date</TableHead>
              <TableHead>Customer</TableHead>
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
                  {[1,2,3,4,5,6,7,8,9].map(j => <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>)}
                </TableRow>
              ))
            ) : sales?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">
                  No sales recorded yet. <Link href="/sales/new" className="underline">Record your first sale</Link>
                </TableCell>
              </TableRow>
            ) : (
              sales?.map((sale) => (
                <TableRow key={sale.id} className="border-border group">
                  <TableCell className="text-muted-foreground">{format(new Date(sale.createdAt), 'MMM dd, yyyy')}</TableCell>
                  <TableCell className="font-medium">{sale.customerName}</TableCell>
                  <TableCell>{sale.perfumeName}</TableCell>
                  <TableCell className="text-muted-foreground">{sale.bottleSize}</TableCell>
                  <TableCell className="text-muted-foreground">{sale.quantity}</TableCell>
                  <TableCell className="font-mono">₹{Number(sale.finalAmount).toLocaleString()}</TableCell>
                  <TableCell className="text-muted-foreground">{sale.paymentMode}</TableCell>
                  <TableCell>
                    <Badge variant="secondary"
                      className={
                        sale.paymentStatus === 'Paid'
                          ? 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-500 hover:bg-amber-500/20'
                      }>
                      {sale.paymentStatus}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      {sale.paymentStatus !== 'Paid' && (
                        <Button variant="ghost" size="sm" onClick={() => handleMarkPaid(sale.id)} className="h-8 w-8 p-0" title="Mark Paid">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        </Button>
                      )}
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

      <AlertDialog open={deleteId !== null} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this sale?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-medium text-foreground">{deleteSaleRef}</span>
              <br />
              This will permanently remove the sale record. The inventory bottles that were deducted will <strong>not</strong> be automatically restored.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete Sale
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageTransition>
  );
}
