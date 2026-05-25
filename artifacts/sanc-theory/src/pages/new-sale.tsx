import { PageTransition } from "@/components/page-transition";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateSale, useListProducts, getListSalesQueryKey } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const formSchema = z.object({
  customerName: z.string().min(1, "Name is required"),
  contactNumber: z.string().min(1, "Contact is required"),
  productId: z.coerce.number().min(1, "Product is required"),
  bottleSize: z.string().min(1, "Size is required"),
  quantity: z.coerce.number().min(1),
  discount: z.coerce.number().default(0),
  paymentMode: z.string().min(1, "Payment mode is required"),
  paymentStatus: z.string().min(1, "Status is required"),
});

export default function NewSale() {
  const [, setLocation] = useLocation();
  const { data: products } = useListProducts();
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
      paymentMode: "Card",
      paymentStatus: "Paid",
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    const product = products?.find(p => p.id === values.productId);
    if (!product) return;

    let sellingPrice = 0;
    if (values.bottleSize === '20ml') sellingPrice = product.sellingPrice20ml;
    else if (values.bottleSize === '30ml') sellingPrice = product.sellingPrice30ml;
    else if (values.bottleSize === '50ml') sellingPrice = product.sellingPrice50ml;

    const finalAmount = (sellingPrice * values.quantity) - values.discount;

    createSale.mutate({
      data: {
        customerName: values.customerName,
        contactNumber: values.contactNumber,
        perfumeName: product.name,
        productId: product.id,
        bottleSize: values.bottleSize,
        quantity: values.quantity,
        sellingPrice,
        discount: values.discount,
        finalAmount,
        paymentMode: values.paymentMode,
        paymentStatus: values.paymentStatus,
      }
    }, {
      onSuccess: () => {
        toast({ title: "Sale recorded successfully" });
        queryClient.invalidateQueries({ queryKey: getListSalesQueryKey() });
        setLocation("/sales");
      }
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
                    <FormLabel>Customer Name</FormLabel>
                    <FormControl><Input {...field} placeholder="Jane Doe" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="contactNumber" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact Number</FormLabel>
                    <FormControl><Input {...field} placeholder="+1..." /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="productId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Perfume</FormLabel>
                    <Select onValueChange={(val) => field.onChange(Number(val))} value={field.value ? String(field.value) : undefined}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select perfume" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {products?.map(p => (
                          <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="bottleSize" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Size</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select size" /></SelectTrigger>
                      </FormControl>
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
                    <FormControl><Input type="number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="discount" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Discount ($)</FormLabel>
                    <FormControl><Input type="number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="paymentMode" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Mode</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select mode" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Cash">Cash</SelectItem>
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
                      <FormControl>
                        <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Paid">Paid</SelectItem>
                        <SelectItem value="Pending">Pending</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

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
