import { useState } from "react";
import { PageTransition } from "@/components/page-transition";
import {
  useListOils, useCreateOil, useUpdateOil, useDeleteOil,
  useListBottles, useCreateBottle, useUpdateBottle, useDeleteBottle,
  getListOilsQueryKey, getListBottlesQueryKey,
} from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

type OilForm = { oilName: string; supplier: string; costPrice: string; quantityRemaining: string; unit: string; reorderLevel: string; batchNumber: string; };
type BottleForm = { bottleSize: string; availableStock: string; bottleCost: string; supplier: string; reorderLevel: string; };

const emptyOil: OilForm = { oilName: "", supplier: "", costPrice: "", quantityRemaining: "", unit: "ml", reorderLevel: "100", batchNumber: "" };
const emptyBottle: BottleForm = { bottleSize: "", availableStock: "", bottleCost: "", supplier: "", reorderLevel: "10" };

export default function Inventory() {
  const { data: oils, isLoading: loadingOils } = useListOils();
  const { data: bottles, isLoading: loadingBottles } = useListBottles();
  const createOil = useCreateOil();
  const updateOil = useUpdateOil();
  const deleteOil = useDeleteOil();
  const createBottle = useCreateBottle();
  const updateBottle = useUpdateBottle();
  const deleteBottle = useDeleteBottle();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [oilForm, setOilForm] = useState<OilForm>(emptyOil);
  const [showOilForm, setShowOilForm] = useState(false);
  const [editOilId, setEditOilId] = useState<number | null>(null);
  const [deleteOilId, setDeleteOilId] = useState<number | null>(null);
  const [deleteOilName, setDeleteOilName] = useState("");

  const [bottleForm, setBottleForm] = useState<BottleForm>(emptyBottle);
  const [showBottleForm, setShowBottleForm] = useState(false);
  const [editBottleId, setEditBottleId] = useState<number | null>(null);
  const [deleteBottleId, setDeleteBottleId] = useState<number | null>(null);
  const [deleteBottleName, setDeleteBottleName] = useState("");

  const invalidateOils = () => queryClient.invalidateQueries({ queryKey: getListOilsQueryKey() });
  const invalidateBottles = () => queryClient.invalidateQueries({ queryKey: getListBottlesQueryKey() });

  const openAddOil = () => { setOilForm(emptyOil); setEditOilId(null); setShowOilForm(true); };
  const openEditOil = (o: NonNullable<typeof oils>[number]) => {
    setOilForm({ oilName: o.oilName, supplier: o.supplier ?? "", costPrice: String(o.costPrice), quantityRemaining: String(o.quantityRemaining), unit: o.unit ?? "ml", reorderLevel: String(o.reorderLevel), batchNumber: o.batchNumber ?? "" });
    setEditOilId(o.id); setShowOilForm(true);
  };
  const handleSaveOil = () => {
    const data = { oilName: oilForm.oilName, supplier: oilForm.supplier || null, costPrice: parseFloat(oilForm.costPrice) || 0, quantityRemaining: parseFloat(oilForm.quantityRemaining) || 0, unit: oilForm.unit, reorderLevel: parseFloat(oilForm.reorderLevel) || 0, batchNumber: oilForm.batchNumber || null };
    if (editOilId !== null) {
      updateOil.mutate({ id: editOilId, data }, { onSuccess: () => { toast({ title: "Oil updated" }); invalidateOils(); setShowOilForm(false); } });
    } else {
      createOil.mutate({ data }, { onSuccess: () => { toast({ title: "Oil added" }); invalidateOils(); setShowOilForm(false); } });
    }
  };
  const handleDeleteOil = () => {
    if (!deleteOilId) return;
    deleteOil.mutate({ id: deleteOilId }, { onSuccess: () => { toast({ title: "Oil deleted" }); invalidateOils(); setDeleteOilId(null); } });
  };

  const openAddBottle = () => { setBottleForm(emptyBottle); setEditBottleId(null); setShowBottleForm(true); };
  const openEditBottle = (b: NonNullable<typeof bottles>[number]) => {
    setBottleForm({ bottleSize: b.bottleSize, availableStock: String(b.availableStock), bottleCost: String(b.bottleCost), supplier: b.supplier ?? "", reorderLevel: String(b.reorderLevel ?? 0) });
    setEditBottleId(b.id); setShowBottleForm(true);
  };
  const handleSaveBottle = () => {
    const data = { bottleSize: bottleForm.bottleSize, availableStock: parseInt(bottleForm.availableStock) || 0, bottleCost: parseFloat(bottleForm.bottleCost) || 0, supplier: bottleForm.supplier || null, reorderLevel: parseInt(bottleForm.reorderLevel) || 0 };
    if (editBottleId !== null) {
      updateBottle.mutate({ id: editBottleId, data }, { onSuccess: () => { toast({ title: "Bottle updated" }); invalidateBottles(); setShowBottleForm(false); } });
    } else {
      createBottle.mutate({ data }, { onSuccess: () => { toast({ title: "Bottle added" }); invalidateBottles(); setShowBottleForm(false); } });
    }
  };
  const handleDeleteBottle = () => {
    if (!deleteBottleId) return;
    deleteBottle.mutate({ id: deleteBottleId }, { onSuccess: () => { toast({ title: "Bottle deleted" }); invalidateBottles(); setDeleteBottleId(null); } });
  };

  const oilField = (key: keyof OilForm, label: string, type = "text", placeholder = "") => (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input type={type} value={oilForm[key]} placeholder={placeholder} onChange={e => setOilForm(f => ({ ...f, [key]: e.target.value }))} />
    </div>
  );
  const bottleField = (key: keyof BottleForm, label: string, type = "text", placeholder = "") => (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input type={type} value={bottleForm[key]} placeholder={placeholder} onChange={e => setBottleForm(f => ({ ...f, [key]: e.target.value }))} />
    </div>
  );

  return (
    <PageTransition className="p-6 md:p-10 max-w-[1600px] mx-auto space-y-12">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Inventory</h1>
        <p className="text-muted-foreground mt-2">Raw materials and packaging stock.</p>
      </div>

      {/* Oils Section */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold">Perfume Oils</h2>
          <Button size="sm" onClick={openAddOil}><Plus className="mr-2 h-4 w-4" />Add Oil</Button>
        </div>
        <div className="border border-border rounded-md bg-card/50 backdrop-blur-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead>Oil Name</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Cost/Unit (₹)</TableHead>
                <TableHead>Remaining</TableHead>
                <TableHead>Reorder At</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loadingOils ? (
                [1, 2].map(i => <TableRow key={i}><TableCell colSpan={7}><Skeleton className="h-4 w-full" /></TableCell></TableRow>)
              ) : oils?.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center h-20 text-muted-foreground">No oils added yet.</TableCell></TableRow>
              ) : oils?.map((oil) => (
                <TableRow key={oil.id} className="border-border">
                  <TableCell className="font-medium">{oil.oilName}</TableCell>
                  <TableCell className="text-muted-foreground">{oil.supplier || "—"}</TableCell>
                  <TableCell className="font-mono">₹{oil.costPrice}</TableCell>
                  <TableCell className="font-mono">{oil.quantityRemaining} {oil.unit}</TableCell>
                  <TableCell className="font-mono text-muted-foreground">{oil.reorderLevel} {oil.unit}</TableCell>
                  <TableCell>
                    {oil.quantityRemaining <= oil.reorderLevel ? (
                      <span className="text-amber-500 text-sm font-medium">Low Stock</span>
                    ) : (
                      <span className="text-emerald-500 text-sm font-medium">Healthy</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => openEditOil(oil)}><Pencil className="h-3.5 w-3.5" /></Button>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive hover:text-destructive" onClick={() => { setDeleteOilId(oil.id); setDeleteOilName(oil.oilName); }}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Bottles Section */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold">Bottles & Packaging</h2>
          <Button size="sm" onClick={openAddBottle}><Plus className="mr-2 h-4 w-4" />Add Bottle</Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {loadingBottles ? (
            [1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full rounded-md" />)
          ) : bottles?.length === 0 ? (
            <div className="col-span-full text-center text-muted-foreground py-12">No bottles added yet.</div>
          ) : bottles?.map((bottle) => (
            <Card key={bottle.id} className="bg-card/50 backdrop-blur-sm border-border">
              <CardHeader className="pb-2">
                <CardTitle className="flex justify-between items-center">
                  <span>{bottle.bottleSize} Bottle</span>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => openEditBottle(bottle)}><Pencil className="h-3.5 w-3.5" /></Button>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive hover:text-destructive" onClick={() => { setDeleteBottleId(bottle.id); setDeleteBottleName(bottle.bottleSize); }}><Trash2 className="h-3.5 w-3.5" /></Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-mono mb-2">{bottle.availableStock}</div>
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Cost: ₹{bottle.bottleCost}</span>
                  <span className={bottle.availableStock <= (bottle.reorderLevel || 0) ? "text-amber-500" : "text-emerald-500"}>
                    {bottle.availableStock <= (bottle.reorderLevel || 0) ? "Low Stock" : "Healthy"}
                  </span>
                </div>
                {bottle.supplier && <div className="text-xs text-muted-foreground mt-1">{bottle.supplier}</div>}
                <div className="text-xs text-muted-foreground mt-1">Reorder at: {bottle.reorderLevel || 0}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Oil Form Dialog */}
      <Dialog open={showOilForm} onOpenChange={setShowOilForm}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editOilId !== null ? "Edit Oil" : "Add Perfume Oil"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              {oilField("oilName", "Oil Name", "text", "e.g. Bergamot")}
              {oilField("supplier", "Supplier", "text", "Supplier name")}
            </div>
            <div className="grid grid-cols-3 gap-4">
              {oilField("costPrice", "Cost/Unit (₹)", "number", "0")}
              {oilField("quantityRemaining", "Stock Qty", "number", "0")}
              {oilField("unit", "Unit", "text", "ml / kg")}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {oilField("reorderLevel", "Reorder Level", "number", "100")}
              {oilField("batchNumber", "Batch Number", "text", "Optional")}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowOilForm(false)}>Cancel</Button>
            <Button onClick={handleSaveOil} disabled={!oilForm.oilName}>{editOilId !== null ? "Update" : "Add Oil"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bottle Form Dialog */}
      <Dialog open={showBottleForm} onOpenChange={setShowBottleForm}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editBottleId !== null ? "Edit Bottle" : "Add Bottle Size"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            {bottleField("bottleSize", "Bottle Size", "text", "e.g. 30ml, 50ml")}
            <div className="grid grid-cols-2 gap-4">
              {bottleField("availableStock", "Stock Qty", "number", "0")}
              {bottleField("bottleCost", "Cost per Bottle (₹)", "number", "0")}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {bottleField("supplier", "Supplier", "text", "Optional")}
              {bottleField("reorderLevel", "Reorder Level", "number", "10")}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBottleForm(false)}>Cancel</Button>
            <Button onClick={handleSaveBottle} disabled={!bottleForm.bottleSize}>{editBottleId !== null ? "Update" : "Add Bottle"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Oil Confirm */}
      <AlertDialog open={deleteOilId !== null} onOpenChange={open => !open && setDeleteOilId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{deleteOilName}"?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently remove this oil from your inventory.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteOil} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Bottle Confirm */}
      <AlertDialog open={deleteBottleId !== null} onOpenChange={open => !open && setDeleteBottleId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteBottleName} Bottle record?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently remove this bottle size from your inventory.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteBottle} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageTransition>
  );
}
