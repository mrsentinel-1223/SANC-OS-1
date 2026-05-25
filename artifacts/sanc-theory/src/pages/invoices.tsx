import { PageTransition } from "@/components/page-transition";
import { useListInvoices } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

export default function Invoices() {
  const { data: invoices, isLoading } = useListInvoices();

  return (
    <PageTransition className="p-6 md:p-10 max-w-[1600px] mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Invoices</h1>
        <p className="text-muted-foreground mt-2">Generated receipts and bills.</p>
      </div>

      <div className="border border-border rounded-md bg-card/50 backdrop-blur-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead>Invoice #</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [1, 2, 3].map(i => (
                <TableRow key={i}><TableCell colSpan={4}><Skeleton className="h-4 w-full" /></TableCell></TableRow>
              ))
            ) : invoices?.length === 0 ? (
               <TableRow><TableCell colSpan={4} className="text-center h-24 text-muted-foreground">No invoices generated.</TableCell></TableRow>
            ) : invoices?.map((inv) => (
              <TableRow key={inv.id} className="border-border">
                <TableCell className="font-mono text-primary">{inv.invoiceNumber}</TableCell>
                <TableCell className="text-muted-foreground">{format(new Date(inv.createdAt), 'MMM dd, yyyy')}</TableCell>
                <TableCell>{inv.customerName}</TableCell>
                <TableCell className="font-mono">${inv.finalAmount.toLocaleString()}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </PageTransition>
  );
}
