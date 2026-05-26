import { useState, useCallback } from "react";
import { PageTransition } from "@/components/page-transition";
import {
  useListProducts, useListCustomers, useCreateSale, useListPackaging, useUpdatePackaging,
  getListSalesQueryKey, getListPackagingQueryKey,
} from "@workspace/api-client-react";
import type { PackagingItem } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2 } from "lucide-react";

type LineItem = {
  id: string;
  productId: number | "";
  customName: string;
  bottleSize: string;
  quantity: number;
  unitPrice: number;
  useCustomName: boolean;
};

type PackagingDeduction = { itemId: number; quantity: number };

const newItem = (): LineItem => ({
  id: crypto.randomUUID(),
  productId: "",
  customName: "",
  bottleSize: "50ml",
  quantity: 1,
  unitPrice: 0,
  useCustomName: false,
});

export default function NewSale() {
  const [, setLocation] = useLocation();
  const { data: products } = useListProducts();
  const { data: customers } = useListCustomers();
  const { data: packagingItems } = useListPackaging();
  const createSale = useCreateSale();
  const updatePackaging = useUpdatePackaging();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [customerName, setCustomerName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [items, setItems] = useState<LineItem[]>([newItem()]);
  const [discount, setDiscount] = useState(0);
  const [paymentMode, setPaymentMode] = useState("Cash");
  const [paymentStatus, setPaymentStatus] = useState("Paid");
  const [orderNotes, setOrderNotes] = useState("");
  const [packagingDeductions, setPackagingDeductions] = useState<PackagingDeduction[]>([]);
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
        if (!updated.useCustomName && patch.productId) {
          updated.customName = "";
        }
      }
      return updated;
    }));
  };

  const addItem = () => setItems(prev => [...prev, newItem()]);
  const removeItem = (id: string) => setItems(prev => prev.filter(i => i.id !== id));

  const togglePackaging = (pkg: PackagingItem) => {
    setPackagingDeductions(prev => {
      const existing = prev.find(d => d.itemId === pkg.id);
      if (existing) return prev.filter(d => d.itemId !== pkg.id);
      return [...prev, { itemId: pkg.id, quantity: 1 }];
    });
  };

  const setPackagingQty = (itemId: number, qty: number) => {
    setPackagingDeductions(prev =>
      prev.map(d => d.itemId === itemId ? { ...d, quantity: Math.max(1, qty) } : d)
    );
  };

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const finalAmount = Math.max(0, subtotal - discount);
  const validItems = items.filter(i => (i.productId || i.customName.trim()) && i.unitPrice > 0 && i.quantity > 0);
  const canSubmit = customerName.trim() && validItems.length > 0 && !submitting;

  const getEffectiveName = (item: LineItem) => {
    if (item.useCustomName && item.customName.trim()) return item.customName.trim();
    const p = products?.find(p => p.id === item.productId);
    return p?.name ?? "Unknown";
  };

  const onSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);

    try {
      for (let idx = 0; idx < validItems.length; idx++) {
        const item = validItems[idx];
        const itemSubtotal = item.unitPrice * item.quantity;
        const proportion = subtotal > 0 ? itemSubtotal / subtotal : 0;
        const isLast = idx === validItems.length - 1;
        const appliedDiscount = isLast
          ? Math.round((discount - validItems.slice(0, idx).reduce((s, vi) => {
              const vSub = vi.unitPrice * vi.quantity;
              return s + Math.round(discount * (vSub / subtotal) * 100) / 100;
            }, 0)) * 100) / 100
          : Math.round((discount * proportion) * 100) / 100;
        const itemFinal = Math.max(0, itemSubtotal - appliedDiscount);

        await new Promise<void>((resolve, reject) => {
          createSale.mutate({
            data: {
              customerName: customerName.trim(),
              contactNumber: contactNumber || null,
              perfumeName: getEffectiveName(item),
              productId: (item.useCustomName || !item.productId) ? null : typeof item.productId === "number" ? item.productId : null,
              bottleSize: item.bottleSize,
              quantity: item.quantity,
              sellingPrice: item.unitPrice,
              discount: appliedDiscount,
              finalAmount: itemFinal,
              paymentMode,
              paymentStatus,
              orderNotes: orderNotes || null,
            }
          }, { onSuccess: () => resolve(), onError: (e) => reject(e) });
        });
      }

      // Deduct packaging
      for (const deduction of packagingDeductions) {
        const pkg = packagingItems?.find(p => p.id === deduction.itemId);
        if (pkg && deduction.quantity > 0) {
          await new Promise<void>((resolve) => {
            updatePackaging.mutate({
              id: deduction.itemId,
              data: { stockQuantity: Math.max(0, pkg.stockQuantity - deduction.quantity) }
            }, { onSuccess: () => resolve(), onError: () => resolve() });
          });
        }
      }

      if (packagingDeductions.length > 0) {
        queryClient.invalidateQueries({ queryKey: getListPackagingQueryKey() });
      }

      toast({ title: `${validItems.length} item${validItems.length > 1 ? "s" : ""} recorded` });
      queryClient.invalidateQueries({ queryKey: getListSalesQueryKey() });
      setLocation("/sales");
    } catch (e) {
      toast({ title: "Error recording sale", description: String(e), variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition className="p-4 md:p-8 max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Record Sale</h1>
        <p className="text-muted-foreground mt-1">Enter new transaction details.</p>
      </div>

      <Card className="bg-card/50 backdrop-blur-sm border-border">
        <CardContent className="pt-6 space-y-7">

          {/* ── Client ── */}
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium mb-3">Client</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Client Name <span className="text-destructive">*</span></Label>
                <Select onValueChange={(val) => {
                  setCustomerName(val);
                  const c = customers?.find(c => c.name === val);
                  if (c?.contactNumber) setContactNumber(c.contactNumber);
                }}>
                  <SelectTrigger><SelectValue placeholder="Select existing client" /></SelectTrigger>
                  <SelectContent>
                    {customers?.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Input value={customerName} placeholder="Or type new name (auto-creates client)"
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

            <div className="space-y-4">
              {items.map((item) => {
                const itemTotal = item.unitPrice * item.quantity;
                const selectedProduct = products?.find(p => p.id === item.productId);
                return (
                  <div key={item.id} className="bg-muted/20 rounded-md p-3 space-y-2 border border-border/50">
                    <div className="flex items-start gap-2">
                      {/* Perfume select or custom input */}
                      <div className="flex-1 min-w-0">
                        {item.useCustomName ? (
                          <Input
                            value={item.customName}
                            placeholder="Type perfume name..."
                            className="h-9 text-sm"
                            onChange={e => updateItem(item.id, { customName: e.target.value })}
                          />
                        ) : (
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
                        )}
                      </div>
                      <Button
                        type="button" variant="outline" size="sm"
                        className="h-9 text-xs shrink-0"
                        onClick={() => updateItem(item.id, { useCustomName: !item.useCustomName, customName: "", unitPrice: item.useCustomName ? getUnitPrice(item.productId, item.bottleSize) : 0 })}
                      >
                        {item.useCustomName ? "Use List" : "Custom"}
                      </Button>
                      <Button
                        type="button" variant="ghost" size="sm"
                        className="h-9 w-9 p-0 text-muted-foreground hover:text-destructive shrink-0"
                        disabled={items.length === 1}
                        onClick={() => removeItem(item.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    {/* If custom name, show unit price input too */}
                    {item.useCustomName && (
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <p className="text-[11px] text-muted-foreground">Unit Price (₹)</p>
                          <Input
                            type="number" min={0} value={item.unitPrice || ""}
                            placeholder="0" className="h-8 text-sm font-mono"
                            onChange={e => updateItem(item.id, { unitPrice: parseFloat(e.target.value) || 0 })}
                          />
                        </div>
                        <div className="space-y-1">
                          <p className="text-[11px] text-muted-foreground">Auto-price from product</p>
                          <Select
                            value={item.productId ? String(item.productId) : undefined}
                            onValueChange={val => {
                              const price = getUnitPrice(Number(val), item.bottleSize);
                              updateItem(item.id, { productId: Number(val), unitPrice: price });
                            }}
                          >
                            <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Optional" /></SelectTrigger>
                            <SelectContent>
                              {products?.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}

                    {/* Size / Qty row */}
                    <div className="grid grid-cols-[100px_80px_1fr_1fr] gap-2 items-end">
                      <div className="space-y-1">
                        <p className="text-[11px] text-muted-foreground">Size</p>
                        <Select value={item.bottleSize} onValueChange={val => updateItem(item.id, { bottleSize: val })}>
                          <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="20ml">20ml</SelectItem>
                            <SelectItem value="30ml">30ml</SelectItem>
                            <SelectItem value="50ml">50ml</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[11px] text-muted-foreground">Qty</p>
                        <Input type="number" min={1} value={item.quantity} className="h-8 text-sm"
                          onChange={e => updateItem(item.id, { quantity: Math.max(1, parseInt(e.target.value) || 1) })} />
                      </div>
                      <div className="space-y-1">
                        <p className="text-[11px] text-muted-foreground">Unit ₹</p>
                        <div className="h-8 flex items-center px-2 bg-muted/30 rounded-md text-sm font-mono border border-border">
                          {item.unitPrice > 0 ? `₹${item.unitPrice.toLocaleString("en-IN")}` : <span className="text-muted-foreground text-xs">—</span>}
                        </div>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[11px] text-muted-foreground">Total ₹</p>
                        <div className="h-8 flex items-center px-2 bg-muted/30 rounded-md text-sm font-mono border border-border">
                          {itemTotal > 0 ? `₹${itemTotal.toLocaleString("en-IN")}` : <span className="text-muted-foreground text-xs">—</span>}
                        </div>
                      </div>
                    </div>

                    {/* Show selected product pricing hint */}
                    {selectedProduct && !item.useCustomName && (
                      <p className="text-[11px] text-muted-foreground">
                        {selectedProduct.name} — 20ml: ₹{selectedProduct.sellingPrice20ml} · 30ml: ₹{selectedProduct.sellingPrice30ml} · 50ml: ₹{selectedProduct.sellingPrice50ml}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Totals */}
            <div className="mt-4 pt-4 border-t border-border space-y-2">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Subtotal</span>
                <span className="font-mono">₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-muted-foreground">Discount (₹)</span>
                <Input type="number" min={0} value={discount || ""} placeholder="0"
                  className="w-32 h-8 text-sm text-right font-mono"
                  onChange={e => setDiscount(parseFloat(e.target.value) || 0)} />
              </div>
              <div className="flex justify-between font-semibold">
                <span>Final Amount</span>
                <span className="font-mono text-lg">₹{finalAmount.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* ── Packaging ── */}
          {packagingItems && packagingItems.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium mb-3">
                Packaging <span className="normal-case font-normal">(auto-deduct stock)</span>
              </p>
              <div className="space-y-2">
                {packagingItems.map(pkg => {
                  const deduction = packagingDeductions.find(d => d.itemId === pkg.id);
                  const checked = !!deduction;
                  return (
                    <div key={pkg.id} className="flex items-center gap-3">
                      <Checkbox
                        id={`pkg-${pkg.id}`}
                        checked={checked}
                        onCheckedChange={() => togglePackaging(pkg)}
                      />
                      <label htmlFor={`pkg-${pkg.id}`} className="flex-1 text-sm cursor-pointer">
                        {pkg.name}
                        <span className="text-muted-foreground ml-1.5 text-xs">({pkg.stockQuantity} in stock)</span>
                      </label>
                      {checked && (
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-muted-foreground">Deduct:</span>
                          <Input
                            type="number" min={1} max={pkg.stockQuantity}
                            value={deduction.quantity}
                            className="w-16 h-7 text-sm text-center"
                            onChange={e => setPackagingQty(pkg.id, parseInt(e.target.value) || 1)}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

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
            <Textarea value={orderNotes} placeholder="Special instructions..."
              rows={2} onChange={e => setOrderNotes(e.target.value)} />
          </div>

          {/* ── Submit ── */}
          <div className="flex justify-end pt-2 border-t border-border">
            <Button onClick={onSubmit} disabled={!canSubmit} className="px-8">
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
