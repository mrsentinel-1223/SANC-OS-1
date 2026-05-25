import { useState } from "react";
import { PageTransition } from "@/components/page-transition";
import {
  useListTransactions, useGetBalance, useCreateTransaction, useDeleteTransaction,
  getListTransactionsQueryKey, getGetBalanceQueryKey,
} from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

type TxForm = { description: string; amount: string; type: string; mode: string; };
const emptyForm: TxForm = { description: "", amount: "", type: "income", mode: "Cash" };

export default function Transactions() {
  const { data: transactions, isLoading: loadingTx } = useListTransactions();
  const { data: balance, isLoading: loadingBalance } = useGetBalance();
  const createTransaction = useCreateTransaction();
  const deleteTransaction = useDeleteTransaction();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<TxForm>(emptyForm);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteDesc, setDeleteDesc] = useState("");

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetBalanceQueryKey() });
  };

  const handleSubmit = () => {
    createTransaction.mutate({
      data: {
        description: form.description,
        amount: parseFloat(form.amount) || 0,
        type: form.type as "income" | "expense",
        mode: form.mode,
      }
    }, {
      onSuccess: () => { toast({ title: "Transaction recorded" }); invalidate(); setShowForm(false); setForm(emptyForm); },
    });
  };

  const handleDelete = () => {
    if (!deleteId) return;
    deleteTransaction.mutate({ id: deleteId }, {
      onSuccess: () => { toast({ title: "Transaction deleted" }); invalidate(); setDeleteId(null); },
    });
  };

  return (
    <PageTransition className="p-6 md:p-10 max-w-[1600px] mx-auto space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Ledger</h1>
          <p className="text-muted-foreground mt-2">Cash and bank statements.</p>
        </div>
        <Button onClick={() => { setForm(emptyForm); setShowForm(true); }}>
          <Plus className="mr-2 h-4 w-4" />Add Entry
        </Button>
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
                <div className="text-2xl font-mono">₹{(b.val || 0).toLocaleString()}</div>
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
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loadingTx ? (
              [1, 2, 3].map(i => (
                <TableRow key={i}><TableCell colSpan={6}><Skeleton className="h-4 w-full" /></TableCell></TableRow>
              ))
            ) : transactions?.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center h-24 text-muted-foreground">No transactions found.</TableCell></TableRow>
            ) : transactions?.map((tx) => (
              <TableRow key={tx.id} className="border-border group">
                <TableCell className="text-muted-foreground">{format(new Date(tx.createdAt), 'MMM dd, yyyy')}</TableCell>
                <TableCell>{tx.description}</TableCell>
                <TableCell className="text-muted-foreground">{tx.mode}</TableCell>
                <TableCell>
                  <span className={tx.type === 'income' ? 'text-emerald-500 text-sm' : 'text-red-400 text-sm'}>
                    {tx.type === 'income' ? 'Income' : 'Expense'}
                  </span>
                </TableCell>
                <TableCell className={`text-right font-mono ${tx.type === 'income' ? 'text-emerald-500' : 'text-red-400'}`}>
                  {tx.type === 'income' ? '+' : '-'}₹{Number(tx.amount).toLocaleString()}
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => { setDeleteId(tx.id); setDeleteDesc(tx.description); }}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Add Transaction Dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Manual Entry</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input value={form.description} placeholder="e.g. Supplier payment, rent..." onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Amount (₹)</Label>
                <Input type="number" value={form.amount} placeholder="0" onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="income">Income</SelectItem>
                    <SelectItem value="expense">Expense</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Payment Mode</Label>
              <Select value={form.mode} onValueChange={v => setForm(f => ({ ...f, mode: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Cash">Cash</SelectItem>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="Card">Card</SelectItem>
                  <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={!form.description || !form.amount || createTransaction.isPending}>
              Add Entry
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <AlertDialog open={deleteId !== null} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this entry?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-medium text-foreground">"{deleteDesc}"</span>
              <br />
              This will permanently remove this transaction record and affect your balance totals.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageTransition>
  );
}
