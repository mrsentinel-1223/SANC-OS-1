import { useState } from "react";
import { PageTransition } from "@/components/page-transition";
import {
  useListProducts, useCreateProduct, useUpdateProduct, useDeleteProduct,
  getListProductsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

type ProductForm = {
  name: string;
  description: string;
  category: string;
  sellingPrice20ml: string;
  sellingPrice30ml: string;
  sellingPrice50ml: string;
  costPrice: string;
};

const emptyForm: ProductForm = {
  name: "", description: "", category: "Perfume",
  sellingPrice20ml: "", sellingPrice30ml: "", sellingPrice50ml: "", costPrice: "",
};

export default function Products() {
  const { data: products, isLoading } = useListProducts();
  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteName, setDeleteName] = useState("");
  const [form, setForm] = useState<ProductForm>(emptyForm);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });

  const openAdd = () => { setForm(emptyForm); setEditId(null); setShowForm(true); };
  const openEdit = (p: NonNullable<typeof products>[number]) => {
    setForm({
      name: p.name,
      description: p.description ?? "",
      category: p.category ?? "Perfume",
      sellingPrice20ml: String(p.sellingPrice20ml),
      sellingPrice30ml: String(p.sellingPrice30ml),
      sellingPrice50ml: String(p.sellingPrice50ml),
      costPrice: String(p.costPrice ?? ""),
    });
    setEditId(p.id);
    setShowForm(true);
  };

  const handleSubmit = () => {
    const data = {
      name: form.name,
      description: form.description || null,
      category: form.category || null,
      sellingPrice20ml: parseFloat(form.sellingPrice20ml) || 0,
      sellingPrice30ml: parseFloat(form.sellingPrice30ml) || 0,
      sellingPrice50ml: parseFloat(form.sellingPrice50ml) || 0,
      costPrice: parseFloat(form.costPrice) || 0,
    };
    if (editId !== null) {
      updateProduct.mutate({ id: editId, data }, {
        onSuccess: () => { toast({ title: "Perfume updated" }); invalidate(); setShowForm(false); },
      });
    } else {
      createProduct.mutate({ data }, {
        onSuccess: () => { toast({ title: "Perfume added" }); invalidate(); setShowForm(false); },
      });
    }
  };

  const handleDelete = () => {
    if (deleteId === null) return;
    deleteProduct.mutate({ id: deleteId }, {
      onSuccess: () => { toast({ title: "Perfume deleted" }); invalidate(); setDeleteId(null); },
    });
  };

  const field = (key: keyof ProductForm, label: string, type = "text", placeholder = "") => (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input
        type={type}
        value={form[key]}
        placeholder={placeholder}
        onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
      />
    </div>
  );

  return (
    <PageTransition className="p-6 md:p-10 max-w-[1600px] mx-auto space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Collection</h1>
          <p className="text-muted-foreground mt-2">Perfume catalog and pricing.</p>
        </div>
        <Button onClick={openAdd}><Plus className="mr-2 h-4 w-4" />Add Perfume</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          [1, 2, 3].map(i => (
            <Card key={i} className="bg-card/50 backdrop-blur-sm border-border">
              <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
              <CardContent className="space-y-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </CardContent>
            </Card>
          ))
        ) : products?.length === 0 ? (
          <div className="col-span-full text-center text-muted-foreground py-20">
            <p className="text-lg font-medium mb-2">No perfumes yet</p>
            <p className="text-sm mb-6">Add your first perfume to get started</p>
            <Button onClick={openAdd}><Plus className="mr-2 h-4 w-4" />Add Perfume</Button>
          </div>
        ) : (
          products?.map((product) => (
            <Card key={product.id} className="bg-card/50 backdrop-blur-sm border-border overflow-hidden hover:border-primary/50 transition-colors">
              <CardHeader className="pb-2">
                <CardTitle className="flex justify-between items-start gap-2">
                  <div>
                    <div>{product.name}</div>
                    <div className="text-xs font-normal text-muted-foreground uppercase tracking-widest mt-0.5">{product.category}</div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => openEdit(product)}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                      onClick={() => { setDeleteId(product.id); setDeleteName(product.name); }}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground mb-6 line-clamp-2 min-h-[40px]">
                  {product.description || "A signature fragrance."}
                </div>
                <div className="space-y-2">
                  {[
                    { size: "20ml", price: product.sellingPrice20ml },
                    { size: "30ml", price: product.sellingPrice30ml },
                    { size: "50ml", price: product.sellingPrice50ml },
                  ].map(({ size, price }) => (
                    <div key={size} className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">{size}</span>
                      <span className="font-mono">₹{Number(price).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-6 pt-4 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
                  <span>Total Sold: {product.totalSold || 0}</span>
                  {product.costPrice ? <span>Cost: ₹{Number(product.costPrice).toLocaleString()}</span> : null}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editId !== null ? "Edit Perfume" : "Add New Perfume"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              {field("name", "Perfume Name", "text", "e.g. Noir Absolu")}
              {field("category", "Category", "text", "e.g. Oud, Floral")}
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea
                value={form.description}
                placeholder="A short description of this fragrance..."
                rows={2}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              {field("sellingPrice20ml", "Price 20ml (₹)", "number", "0")}
              {field("sellingPrice30ml", "Price 30ml (₹)", "number", "0")}
              {field("sellingPrice50ml", "Price 50ml (₹)", "number", "0")}
            </div>
            {field("costPrice", "Cost Price (₹)", "number", "0")}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={!form.name || createProduct.isPending || updateProduct.isPending}>
              {editId !== null ? "Update" : "Add Perfume"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteId !== null} onOpenChange={open => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deleteName}"?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove this perfume from your catalog. Sales records referencing it will not be affected.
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
