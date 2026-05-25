import { PageTransition } from "@/components/page-transition";
import { useListSales, useMarkSalePaid, getListSalesQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { Link } from "wouter";
import { Plus, CheckCircle2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function Sales() {
  const { data: sales, isLoading } = useListSales();
  const markPaid = useMarkSalePaid();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleMarkPaid = (id: number) => {
    markPaid.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Sale marked as paid" });
        queryClient.invalidateQueries({ queryKey: getListSalesQueryKey() });
      }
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
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [1, 2, 3, 4].map(i => (
                <TableRow key={i} className="border-border">
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-8 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : sales?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  No sales recorded yet.
                </TableCell>
              </TableRow>
            ) : (
              sales?.map((sale) => (
                <TableRow key={sale.id} className="border-border group">
                  <TableCell className="text-muted-foreground">{format(new Date(sale.createdAt), 'MMM dd, yyyy')}</TableCell>
                  <TableCell className="font-medium">{sale.customerName}</TableCell>
                  <TableCell>{sale.perfumeName}</TableCell>
                  <TableCell className="text-muted-foreground">{sale.bottleSize}</TableCell>
                  <TableCell className="font-mono">${sale.finalAmount.toLocaleString()}</TableCell>
                  <TableCell>
                    <Badge variant={sale.paymentStatus === 'Paid' ? 'default' : sale.paymentStatus === 'Pending' ? 'destructive' : 'secondary'}
                           className={sale.paymentStatus === 'Paid' ? 'bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20' : 
                                      sale.paymentStatus === 'Pending' ? 'bg-amber-500/10 text-amber-500 hover:bg-amber-500/20' : ''}>
                      {sale.paymentStatus}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {sale.paymentStatus !== 'Paid' && (
                      <Button variant="ghost" size="sm" onClick={() => handleMarkPaid(sale.id)} className="h-8 w-8 p-0" title="Mark Paid">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </PageTransition>
  );
}
