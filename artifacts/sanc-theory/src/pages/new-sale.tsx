import { PageTransition } from "@/components/page-transition";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useCreateSale, useListProducts, useListCustomers, getListSalesQueryKey } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";

const formSchema = z.object({
  customerName: z.string().min(1, "Name is required"),
  contactNumber: z.string().optional(),
  productId: z.coerce.number().min(1, "Product is required"),
  bottleSize: z.string().min(1, "Size is required"),
  quantity: z.coerce.number().min(1),
  discount: z.coerce.number().default(0),
  paymentMode: z.string().min(1, "Payment mode is required"),
  paymentStatus: z.string().min(1, "Status is required"),
  orderNotes: z.string().optional(),
});

export default function NewSale() {
  const [, setLocation] = useLocation();
  const { data: products } = useListProducts();
  const { data: customers } = useListCustomers();
  const createSale = useCreateSale();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      customerName: "",
      contactNumber: "",
      bottleSize: "50ml",
      quantity: 1,
      discount: 0,
      paymentMode: "Cash",
      paymentStatus: "Paid",
      orderNotes: "",
    },
  });

  const selectedProductId = form.watch("productId");
  const selectedBottleSize = form.watch("bottleSize");
  const quantity = form.watch("quantity");
  const discount = form.watch("discount");

  const selectedProduct = products?.find(p => p.id === selectedProductId);
  const priceMap: Record<string, number> = {
    "20ml": selectedProduct ? Number(selectedProduct.sellingPrice20ml) : 0,
    "30ml": selectedProduct ? Number(selectedProduct.sellingPrice30ml) : 0,
    "50ml": selectedProduct ? Number(selectedProduct.sellingPrice50ml) : 0,
  };
  const unitPrice = priceMap[selectedBottleSize] || 0;
  const subtotal = unitPrice * (quantity || 0);
  const finalAmount = Math.max(0, subtotal - (discount || 0));

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    if (!selectedProduct) return;

    createSale.mutate({
      data: {
        customerName: values.customerName,
        contactNumber: values.contactNumber || null,
        perfumeName: selectedProduct.name,
        productId: selectedProduct.id,
        bottleSize: values.bottleSize,
        quantity: values.quantity,
        sellingPrice: unitPrice,
        discount: values.discount,
        finalAmount,
        paymentMode: values.paymentMode,
        paymentStatus: values.paymentStatus,
        orderNotes: values.orderNotes || null,
      }
    }, {
      onSuccess: () => {
        toast({ title: "Sale recorded successfully" });
        queryClient.invalidateQueries({ queryKey: getListSalesQueryKey() });
        setLocation("/sales");
      },
      onError: (e) => toast({ title: "Error recording sale", description: String(e), variant: "destructive" }),
    });
  };

  return (
    <PageTransition className="p-6 md:p-10 max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Record Sale</h1>
        <p className="text-muted-foreground mt-2">Enter new transaction details.</p>
      </div>

      <Card className="bg-card/50 backdrop-blur-sm border-border">
        <CardContent className="pt-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">

              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="customerName" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Client Name <span className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <Select onValueChange={(val) => {
                        if (val === "__manual__") return;
                        const customer = customers?.find(c => c.name === val);
                        field.onChange(val);
                        if (customer?.contactNumber) form.setValue("contactNumber", customer.contactNumber);
                      }} value={undefined}>
                        <SelectTrigger className="mb-2"><SelectValue placeholder="Select existing client" /></SelectTrigger>
                        <SelectContent>
                          {customers?.map(c => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormControl><Input {...field} placeholder="Or type name manually" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="contactNumber" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number <span className="text-muted-foreground text-xs">(optional)</span></FormLabel>
                    <FormControl><Input {...field} placeholder="+91 98765 43210" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="productId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Perfume <span className="text-destructive">*</span></FormLabel>
                    <Select onValueChange={(val) => field.onChange(Number(val))} value={field.value ? String(field.value) : undefined}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select perfume" /></SelectTrigger></FormControl>
                      <SelectContent>
                        {products?.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="bottleSize" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Size <span className="text-destructive">*</span></FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select size" /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="20ml">20ml</SelectItem>
                        <SelectItem value="30ml">30ml</SelectItem>
                        <SelectItem value="50ml">50ml</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <FormField control={form.control} name="quantity" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Quantity</FormLabel>
                    <FormControl><Input type="number" min={1} {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="discount" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Discount (₹)</FormLabel>
                    <FormControl><Input type="number" min={0} {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="space-y-1.5">
                  <p className="text-sm font-medium">Final Amount</p>
                  <div className="h-10 flex items-center px-3 bg-muted/30 rounded-md font-mono text-sm border border-border">
                    ₹{finalAmount.toLocaleString()}
                  </div>
                </div>
              </div>

              {selectedProduct && unitPrice > 0 && (
                <div className="text-xs text-muted-foreground bg-muted/20 rounded-md px-3 py-2">
                  Unit price: ₹{unitPrice.toLocaleString()} × {quantity || 0} = ₹{subtotal.toLocaleString()}
                  {(discount || 0) > 0 && ` − ₹${discount} discount = ₹${finalAmount.toLocaleString()}`}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="paymentMode" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Mode</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select mode" /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="Cash">Cash</SelectItem>
                        <SelectItem value="UPI">UPI</SelectItem>
                        <SelectItem value="Card">Card</SelectItem>
                        <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="paymentStatus" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="Paid">Paid</SelectItem>
                        <SelectItem value="Partial">Partial</SelectItem>
                        <SelectItem value="Pending">Pending</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <FormField control={form.control} name="orderNotes" render={({ field }) => (
                <FormItem>
                  <FormLabel>Order Notes <span className="text-muted-foreground text-xs">(optional)</span></FormLabel>
                  <FormControl><Textarea {...field} placeholder="Any special instructions or remarks..." rows={2} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <div className="flex justify-end pt-4 border-t border-border">
                <Button type="submit" disabled={createSale.isPending}>
                  {createSale.isPending ? "Recording..." : "Complete Sale"}
                </Button>
              </div>

            </form>
          </Form>
        </CardContent>
      </Card>
    </PageTransition>
  );
}
