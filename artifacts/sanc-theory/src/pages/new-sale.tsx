import { useState, useCallback } from "react";
import { PageTransition } from "@/components/page-transition";
import { useListProducts, useListCustomers, useCreateSale, getListSalesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2 } from "lucide-react";

type LineItem = {
  id: string;
  productId: number | "";
  bottleSize: string;
  quantity: number;
  unitPrice: number;
};

const newItem = (): LineItem => ({
  id: crypto.randomUUID(),
  productId: "",
  bottleSize: "50ml",
  quantity: 1,
  unitPrice: 0,
});

export default function NewSale() {
  const [, setLocation] = useLocation();
  const { data: products } = useListProducts();
  const { data: customers } = useListCustomers();
  const createSale = useCreateSale();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [customerName, setCustomerName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [items, setItems] = useState<LineItem[]>([newItem()]);
  const [discount, setDiscount] = useState(0);
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [paymentStatus, setPaymentStatus] = useState("Paid");
  const [orderNotes, setOrderNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const getUnitPrice = useCallback((productId: number | "", bottleSize: string) => {
    if (!productId) return 0;
    const p = products?.find(p => p.id === productId);
    if (!p) return 0;
    const map: Record<string, number> = {
      "20ml": Number(p.sellingPrice20ml),
      "30ml": Number(p.sellingPrice30ml),
      "50ml": Number(p.sellingPrice50ml),
    };
    return map[bottleSize] ?? 0;
  }, [products]);

  const updateItem = (id: string, patch: Partial<LineItem>) => {
    setItems(prev => prev.map(item => {
      if (item.id !== id) return item;
      const updated = { ...item, ...patch };
      if (patch.productId !== undefined || patch.bottleSize !== undefined) {
        updated.unitPrice = getUnitPrice(updated.productId, updated.bottleSize);
      }
      return updated;
    }));
  };

  const addItem = () => setItems(prev => [...prev, newItem()]);
  const removeItem = (id: string) => setItems(prev => prev.filter(i => i.id !== id));

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const finalAmount = Math.max(0, subtotal - discount);
  const validItems = items.filter(i => i.productId && i.unitPrice > 0 && i.quantity > 0);
  const canSubmit = customerName.trim() && validItems.length > 0 && !submitting;

  const onSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);

    try {
      for (let idx = 0; idx < validItems.length; idx++) {
        const item = validItems[idx];
        const itemSubtotal = item.unitPrice * item.quantity;
        // Distribute discount proportionally; last item absorbs rounding remainder
        const isLast = idx === validItems.length - 1;
        const proportion = subtotal > 0 ? itemSubtotal / subtotal : 0;
        const appliedDiscount = isLast
          ? Math.round((discount * proportion) * 100) / 100
          : Math.round((discount * proportion) * 100) / 100;
        const itemFinal = Math.max(0, itemSubtotal - appliedDiscount);

        const product = products?.find(p => p.id === item.productId);

        await new Promise<void>((resolve, reject) => {
          createSale.mutate({
            data: {
              customerName: customerName.trim(),
              contactNumber: contactNumber || null,
              perfumeName: product?.name ?? "Unknown",
              productId: typeof item.productId === "number" ? item.productId : null,
              bottleSize: item.bottleSize,
              quantity: item.quantity,
              sellingPrice: item.unitPrice,
              discount: appliedDiscount,
              finalAmount: itemFinal,
              paymentMode,
              paymentStatus,
              orderNotes: orderNotes || null,
            }
          }, {
            onSuccess: () => resolve(),
            onError: (e) => reject(e),
          });
        });
      }

      toast({ title: `${validItems.length} item${validItems.length > 1 ? "s" : ""} recorded successfully` });
      queryClient.invalidateQueries({ queryKey: getListSalesQueryKey() });
      setLocation("/sales");
    } catch (e) {
      toast({ title: "Error recording sale", description: String(e), variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="p-6 md:p-10 max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Record Sale</h1>
        <p className="text-muted-foreground mt-2">Enter new transaction details.</p>
      </div>

      <Card className="bg-card/50 backdrop-blur-sm border-border">
        <CardContent className="pt-6 space-y-7">

          {/* ── Client Info ── */}
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium mb-3">Client</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Client Name <span className="text-destructive">*</span></Label>
                <Select onValueChange={(val) => {
                  setCustomerName(val);
                  const c = customers?.find(c => c.name === val);
                  if (c?.contactNumber) setContactNumber(c.contactNumber);
                }}>
                  <SelectTrigger className="mb-2"><SelectValue placeholder="Select existing client" /></SelectTrigger>
                  <SelectContent>
                    {customers?.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input value={customerName} placeholder="Or type name manually"
                  onChange={e => setCustomerName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Phone <span className="text-muted-foreground text-xs">(optional)</span></Label>
                <Input value={contactNumber} placeholder="+91 98765 43210"
                  onChange={e => setContactNumber(e.target.value)} />
              </div>
            </div>
          </div>

          {/* ── Items ── */}
          <div>
            <div className="flex justify-between items-center mb-3">
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Items</p>
              <Button type="button" variant="outline" size="sm" onClick={addItem}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Item
              </Button>
            </div>

            <div className="space-y-3">
              {/* Header row */}
              <div className="grid grid-cols-[1fr_90px_70px_90px_90px_36px] gap-2 px-1">
                {["Perfume", "Size", "Qty", "Unit ₹", "Total ₹", ""].map(h => (
                  <p key={h} className="text-xs text-muted-foreground font-medium">{h}</p>
                ))}
              </div>

              {items.map((item) => {
                const itemTotal = item.unitPrice * item.quantity;
                return (
                  <div key={item.id} className="grid grid-cols-[1fr_90px_70px_90px_90px_36px] gap-2 items-center bg-muted/20 rounded-md p-2">
                    {/* Perfume */}
                    <Select
                      value={item.productId ? String(item.productId) : undefined}
                      onValueChange={val => updateItem(item.id, { productId: Number(val) })}
                    >
                      <SelectTrigger className="h-9 text-sm">
                        <SelectValue placeholder="Select perfume" />
                      </SelectTrigger>
                      <SelectContent>
                        {products?.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}
                      </SelectContent>
                    </Select>

                    {/* Size */}
                    <Select
                      value={item.bottleSize}
                      onValueChange={val => updateItem(item.id, { bottleSize: val })}
                    >
                      <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="20ml">20ml</SelectItem>
                        <SelectItem value="30ml">30ml</SelectItem>
                        <SelectItem value="50ml">50ml</SelectItem>
                      </SelectContent>
                    </Select>

                    {/* Qty */}
                    <Input
                      type="number" min={1} value={item.quantity} className="h-9 text-sm"
                      onChange={e => updateItem(item.id, { quantity: Math.max(1, parseInt(e.target.value) || 1) })}
                    />

                    {/* Unit price (read-only) */}
                    <div className="h-9 flex items-center px-2 bg-muted/30 rounded-md text-sm font-mono border border-border">
                      {item.unitPrice > 0 ? `₹${item.unitPrice.toLocaleString()}` : <span className="text-muted-foreground text-xs">—</span>}
                    </div>

                    {/* Item total */}
                    <div className="h-9 flex items-center px-2 bg-muted/30 rounded-md text-sm font-mono border border-border">
                      {itemTotal > 0 ? `₹${itemTotal.toLocaleString()}` : <span className="text-muted-foreground text-xs">—</span>}
                    </div>

                    {/* Remove */}
                    <Button
                      type="button" variant="ghost" size="sm"
                      className="h-9 w-9 p-0 text-muted-foreground hover:text-destructive"
                      disabled={items.length === 1}
                      onClick={() => removeItem(item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                );
              })}
            </div>

            {/* Totals */}
            <div className="mt-4 pt-4 border-t border-border space-y-2">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Subtotal</span>
                <span className="font-mono">₹{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-muted-foreground">Discount (₹)</span>
                <Input
                  type="number" min={0} value={discount || ""} placeholder="0"
                  className="w-36 h-8 text-sm text-right font-mono"
                  onChange={e => setDiscount(parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="flex justify-between font-semibold">
                <span>Final Amount</span>
                <span className="font-mono text-lg">₹{finalAmount.toLocaleString()}</span>
              </div>
            </div>
          </div>

          {/* ── Payment ── */}
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium mb-3">Payment</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Mode</Label>
                <Select value={paymentMode} onValueChange={setPaymentMode}>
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
                <Label>Status</Label>
                <Select value={paymentStatus} onValueChange={setPaymentStatus}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Paid">Paid</SelectItem>
                    <SelectItem value="Partial">Partial</SelectItem>
                    <SelectItem value="Pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* ── Notes ── */}
          <div className="space-y-1.5">
            <Label>Order Notes <span className="text-muted-foreground text-xs">(optional)</span></Label>
            <Textarea value={orderNotes} placeholder="Special instructions or remarks..."
              rows={2} onChange={e => setOrderNotes(e.target.value)} />
          </div>

          {/* ── Submit ── */}
          <div className="flex justify-end pt-2 border-t border-border">
            <Button
              onClick={onSubmit}
              disabled={!canSubmit}
              className="px-8"
            >
              {submitting
                ? "Recording..."
                : `Complete Sale${validItems.length > 1 ? ` (${validItems.length} items)` : ""}`}
            </Button>
          </div>

        </CardContent>
      </Card>
    </PageTransition>
  );
}
