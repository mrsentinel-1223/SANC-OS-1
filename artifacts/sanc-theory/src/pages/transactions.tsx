import { PageTransition } from "@/components/page-transition";
import { useListTransactions, useGetBalance } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";

export default function Transactions() {
  const { data: transactions, isLoading: loadingTx } = useListTransactions();
  const { data: balance, isLoading: loadingBalance } = useGetBalance();

  return (
    <PageTransition className="p-6 md:p-10 max-w-[1600px] mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Ledger</h1>
        <p className="text-muted-foreground mt-2">Cash and bank statements.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { title: "Cash Balance", val: balance?.cashBalance },
          { title: "Bank Balance", val: balance?.bankBalance },
          { title: "Total Balance", val: balance?.totalBalance },
          { title: "Pending", val: balance?.pendingReceivables },
        ].map((b, i) => (
          <Card key={i} className="bg-card/50 backdrop-blur-sm border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{b.title}</CardTitle>
            </CardHeader>
            <CardContent>
              {loadingBalance ? <Skeleton className="h-8 w-24" /> : (
                <div className="text-2xl font-mono">${(b.val || 0).toLocaleString()}</div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="border border-border rounded-md bg-card/50 backdrop-blur-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Mode</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loadingTx ? (
              [1, 2, 3].map(i => (
                <TableRow key={i}><TableCell colSpan={4}><Skeleton className="h-4 w-full" /></TableCell></TableRow>
              ))
            ) : transactions?.length === 0 ? (
               <TableRow><TableCell colSpan={4} className="text-center h-24 text-muted-foreground">No transactions found.</TableCell></TableRow>
            ) : transactions?.map((tx) => (
              <TableRow key={tx.id} className="border-border">
                <TableCell className="text-muted-foreground">{format(new Date(tx.createdAt), 'MMM dd, yyyy')}</TableCell>
                <TableCell>{tx.description}</TableCell>
                <TableCell className="text-muted-foreground">{tx.mode}</TableCell>
                <TableCell className={`text-right font-mono ${tx.type === 'IN' ? 'text-emerald-500' : ''}`}>
                  {tx.type === 'IN' ? '+' : '-'}${tx.amount.toLocaleString()}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </PageTransition>
  );
}
