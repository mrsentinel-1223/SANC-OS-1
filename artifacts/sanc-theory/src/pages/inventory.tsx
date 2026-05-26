import { useState } from "react";
import { PageTransition } from "@/components/page-transition";
import {
  useListOils, useCreateOil, useUpdateOil, useDeleteOil,
  useListBottles, useCreateBottle, useUpdateBottle, useDeleteBottle,
  useListPackaging, useCreatePackaging, useUpdatePackaging, useDeletePackaging,
  getListOilsQueryKey, getListBottlesQueryKey, getListPackagingQueryKey,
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
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

type Tab = "oils" | "bottles" | "packaging";
type OilForm = { oilName: string; supplier: string; costPrice: string; quantityRemaining: string; unit: string; reorderLevel: string; batchNumber: string; };
type BottleForm = { bottleSize: string; availableStock: string; bottleCost: string; supplier: string; reorderLevel: string; };
type PackagingForm = { name: string; category: string; stockQuantity: string; reorderLevel: string; costPerUnit: string; supplier: string; };

const emptyOil: OilForm = { oilName: "", supplier: "", costPrice: "", quantityRemaining: "", unit: "ml", reorderLevel: "100", batchNumber: "" };
const emptyBottle: BottleForm = { bottleSize: "", availableStock: "", bottleCost: "", supplier: "", reorderLevel: "10" };
const emptyPkg: PackagingForm = { name: "", category: "box", stockQuantity: "", reorderLevel: "10", costPerUnit: "", supplier: "" };

const PACKAGING_CATEGORIES = ["box", "bag", "potli", "wrap", "ribbon", "label", "other"];

export default function Inventory() {
  const [tab, setTab] = useState<Tab>("oils");

  const { data: oils, isLoading: loadingOils } = useListOils();
  const { data: bottles, isLoading: loadingBottles } = useListBottles();
  const { data: packaging, isLoading: loadingPkg } = useListPackaging();

  const createOil = useCreateOil(); const updateOil = useUpdateOil(); const deleteOil = useDeleteOil();
  const createBottle = useCreateBottle(); const updateBottle = useUpdateBottle(); const deleteBottle = useDeleteBottle();
  const createPkg = useCreatePackaging(); const updatePkg = useUpdatePackaging(); const deletePkg = useDeletePackaging();

  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Oils state
  const [oilForm, setOilForm] = useState<OilForm>(emptyOil);
  const [showOilForm, setShowOilForm] = useState(false);
  const [editOilId, setEditOilId] = useState<number | null>(null);
  const [deleteOilId, setDeleteOilId] = useState<number | null>(null);
  const [deleteOilName, setDeleteOilName] = useState("");

  // Bottles state
  const [bottleForm, setBottleForm] = useState<BottleForm>(emptyBottle);
  const [showBottleForm, setShowBottleForm] = useState(false);
  const [editBottleId, setEditBottleId] = useState<number | null>(null);
  const [deleteBottleId, setDeleteBottleId] = useState<number | null>(null);
  const [deleteBottleName, setDeleteBottleName] = useState("");

  // Packaging state
  const [pkgForm, setPkgForm] = useState<PackagingForm>(emptyPkg);
  const [showPkgForm, setShowPkgForm] = useState(false);
  const [editPkgId, setEditPkgId] = useState<number | null>(null);
  const [deletePkgId, setDeletePkgId] = useState<number | null>(null);
  const [deletePkgName, setDeletePkgName] = useState("");

  const inv = (qKey: ReturnType<typeof getListOilsQueryKey> | ReturnType<typeof getListBottlesQueryKey> | ReturnType<typeof getListPackagingQueryKey>) =>
    queryClient.invalidateQueries({ queryKey: qKey });

  // Oil handlers
  const openAddOil = () => { setOilForm(emptyOil); setEditOilId(null); setShowOilForm(true); };
  const openEditOil = (o: NonNullable<typeof oils>[number]) => {
    setOilForm({ oilName: o.oilName, supplier: o.supplier ?? "", costPrice: String(o.costPrice), quantityRemaining: String(o.quantityRemaining), unit: o.unit ?? "ml", reorderLevel: String(o.reorderLevel), batchNumber: o.batchNumber ?? "" });
    setEditOilId(o.id); setShowOilForm(true);
  };
  const handleSaveOil = () => {
    const data = { oilName: oilForm.oilName, supplier: oilForm.supplier || null, costPrice: parseFloat(oilForm.costPrice) || 0, quantityRemaining: parseFloat(oilForm.quantityRemaining) || 0, unit: oilForm.unit, reorderLevel: parseFloat(oilForm.reorderLevel) || 0, batchNumber: oilForm.batchNumber || null };
    const cb = { onSuccess: () => { toast({ title: editOilId !== null ? "Oil updated" : "Oil added" }); inv(getListOilsQueryKey()); setShowOilForm(false); } };
    editOilId !== null ? updateOil.mutate({ id: editOilId, data }, cb) : createOil.mutate({ data }, cb);
  };
  const handleDeleteOil = () => {
    if (!deleteOilId) return;
    deleteOil.mutate({ id: deleteOilId }, { onSuccess: () => { toast({ title: "Oil deleted" }); inv(getListOilsQueryKey()); setDeleteOilId(null); } });
  };

  // Bottle handlers
  const openAddBottle = () => { setBottleForm(emptyBottle); setEditBottleId(null); setShowBottleForm(true); };
  const openEditBottle = (b: NonNullable<typeof bottles>[number]) => {
    setBottleForm({ bottleSize: b.bottleSize, availableStock: String(b.availableStock), bottleCost: String(b.bottleCost), supplier: b.supplier ?? "", reorderLevel: String(b.reorderLevel ?? 0) });
    setEditBottleId(b.id); setShowBottleForm(true);
  };
  const handleSaveBottle = () => {
    const data = { bottleSize: bottleForm.bottleSize, availableStock: parseInt(bottleForm.availableStock) || 0, bottleCost: parseFloat(bottleForm.bottleCost) || 0, supplier: bottleForm.supplier || null, reorderLevel: parseInt(bottleForm.reorderLevel) || 0 };
    const cb = { onSuccess: () => { toast({ title: editBottleId !== null ? "Bottle updated" : "Bottle added" }); inv(getListBottlesQueryKey()); setShowBottleForm(false); } };
    editBottleId !== null ? updateBottle.mutate({ id: editBottleId, data }, cb) : createBottle.mutate({ data }, cb);
  };
  const handleDeleteBottle = () => {
    if (!deleteBottleId) return;
    deleteBottle.mutate({ id: deleteBottleId }, { onSuccess: () => { toast({ title: "Bottle deleted" }); inv(getListBottlesQueryKey()); setDeleteBottleId(null); } });
  };

  // Packaging handlers
  const openAddPkg = () => { setPkgForm(emptyPkg); setEditPkgId(null); setShowPkgForm(true); };
  const openEditPkg = (p: NonNullable<typeof packaging>[number]) => {
    setPkgForm({ name: p.name, category: p.category, stockQuantity: String(p.stockQuantity), reorderLevel: String(p.reorderLevel), costPerUnit: String(p.costPerUnit), supplier: p.supplier ?? "" });
    setEditPkgId(p.id); setShowPkgForm(true);
  };
  const handleSavePkg = () => {
    const data = { name: pkgForm.name, category: pkgForm.category, stockQuantity: parseInt(pkgForm.stockQuantity) || 0, reorderLevel: parseInt(pkgForm.reorderLevel) || 10, costPerUnit: parseFloat(pkgForm.costPerUnit) || 0, supplier: pkgForm.supplier || null };
    const cb = { onSuccess: () => { toast({ title: editPkgId !== null ? "Item updated" : "Packaging added" }); inv(getListPackagingQueryKey()); setShowPkgForm(false); } };
    editPkgId !== null ? updatePkg.mutate({ id: editPkgId, data }, cb) : createPkg.mutate({ data }, cb);
  };
  const handleDeletePkg = () => {
    if (!deletePkgId) return;
    deletePkg.mutate({ id: deletePkgId }, { onSuccess: () => { toast({ title: "Packaging deleted" }); inv(getListPackagingQueryKey()); setDeletePkgId(null); } });
  };

  const oilF = (key: keyof OilForm, label: string, type = "text", placeholder = "") => (
    <div className="space-y-1.5"><Label>{label}</Label>
      <Input type={type} value={oilForm[key]} placeholder={placeholder} onChange={e => setOilForm(f => ({ ...f, [key]: e.target.value }))} />
    </div>
  );
  const bottleF = (key: keyof BottleForm, label: string, type = "text", placeholder = "") => (
    <div className="space-y-1.5"><Label>{label}</Label>
      <Input type={type} value={bottleForm[key]} placeholder={placeholder} onChange={e => setBottleForm(f => ({ ...f, [key]: e.target.value }))} />
    </div>
  );
  const pkgF = (key: keyof PackagingForm, label: string, type = "text", placeholder = "") => (
    <div className="space-y-1.5"><Label>{label}</Label>
      <Input type={type} value={pkgForm[key]} placeholder={placeholder} onChange={e => setPkgForm(f => ({ ...f, [key]: e.target.value }))} />
    </div>
  );

  const tabClass = (t: Tab) => `px-4 py-2 text-sm font-medium rounded-md transition-colors cursor-pointer ${
    tab === t ? "bg-card border border-border text-foreground" : "text-muted-foreground hover:text-foreground"
  }`;

  return (
    <PageTransition className="p-4 md:p-8 max-w-[1600px] mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Inventory</h1>
        <p className="text-muted-foreground mt-1">Oils, bottles, and packaging stock.</p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-muted/30 rounded-lg w-fit">
        <button className={tabClass("oils")} onClick={() => setTab("oils")}>Fragrance Oils</button>
        <button className={tabClass("bottles")} onClick={() => setTab("bottles")}>Bottles</button>
        <button className={tabClass("packaging")} onClick={() => setTab("packaging")}>Packaging</button>
      </div>

      {/* ─── Oils Tab ─── */}
      {tab === "oils" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Fragrance Oils</h2>
            <Button size="sm" onClick={openAddOil}><Plus className="mr-2 h-4 w-4" />Add Oil</Button>
          </div>
          <div className="border border-border rounded-md bg-card/50 backdrop-blur-sm overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead>Oil Name</TableHead><TableHead>Supplier</TableHead>
                  <TableHead>Cost/Unit (₹)</TableHead><TableHead>Remaining</TableHead>
                  <TableHead>Reorder At</TableHead><TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingOils ? [1,2].map(i => <TableRow key={i}><TableCell colSpan={7}><Skeleton className="h-4 w-full" /></TableCell></TableRow>)
                : oils?.length === 0 ? <TableRow><TableCell colSpan={7} className="text-center h-20 text-muted-foreground">No oils added yet.</TableCell></TableRow>
                : oils?.map(oil => (
                  <TableRow key={oil.id} className="border-border">
                    <TableCell className="font-medium">{oil.oilName}</TableCell>
                    <TableCell className="text-muted-foreground">{oil.supplier || "—"}</TableCell>
                    <TableCell className="font-mono">₹{oil.costPrice}</TableCell>
                    <TableCell className="font-mono">{oil.quantityRemaining} {oil.unit}</TableCell>
                    <TableCell className="font-mono text-muted-foreground">{oil.reorderLevel} {oil.unit}</TableCell>
                    <TableCell>
                      <span className={`text-sm font-medium ${oil.quantityRemaining <= oil.reorderLevel ? "text-amber-500" : "text-emerald-500"}`}>
                        {oil.quantityRemaining <= oil.reorderLevel ? "Low Stock" : "Healthy"}
                      </span>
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
      )}

      {/* ─── Bottles Tab ─── */}
      {tab === "bottles" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Bottles</h2>
            <Button size="sm" onClick={openAddBottle}><Plus className="mr-2 h-4 w-4" />Add Bottle</Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            {loadingBottles ? [1,2,3].map(i => <Skeleton key={i} className="h-32 w-full rounded-md" />)
            : bottles?.length === 0 ? <div className="col-span-full text-center text-muted-foreground py-12">No bottles added yet.</div>
            : bottles?.map(bottle => (
              <Card key={bottle.id} className="bg-card/50 backdrop-blur-sm border-border">
                <CardHeader className="pb-2">
                  <CardTitle className="flex justify-between items-center text-base">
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
      )}

      {/* ─── Packaging Tab ─── */}
      {tab === "packaging" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">Packaging Items</h2>
            <Button size="sm" onClick={openAddPkg}><Plus className="mr-2 h-4 w-4" />Add Item</Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            {loadingPkg ? [1,2,3].map(i => <Skeleton key={i} className="h-32 w-full rounded-md" />)
            : packaging?.length === 0 ? (
              <div className="col-span-full text-center text-muted-foreground py-12">
                <p>No packaging items yet.</p>
                <p className="text-xs mt-1">Add boxes, jute potlis, bags etc. and link them to sales.</p>
              </div>
            ) : packaging?.map(item => (
              <Card key={item.id} className="bg-card/50 backdrop-blur-sm border-border">
                <CardHeader className="pb-2">
                  <CardTitle className="flex justify-between items-start text-base">
                    <div>
                      <div>{item.name}</div>
                      <div className="text-xs font-normal text-muted-foreground capitalize mt-0.5">{item.category}</div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => openEditPkg(item)}><Pencil className="h-3.5 w-3.5" /></Button>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-destructive hover:text-destructive" onClick={() => { setDeletePkgId(item.id); setDeletePkgName(item.name); }}><Trash2 className="h-3.5 w-3.5" /></Button>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-mono mb-2">{item.stockQuantity}</div>
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>Cost: ₹{item.costPerUnit}</span>
                    <span className={item.stockQuantity <= item.reorderLevel ? "text-amber-500" : "text-emerald-500"}>
                      {item.stockQuantity <= item.reorderLevel ? "Low Stock" : "Healthy"}
                    </span>
                  </div>
                  {item.supplier && <div className="text-xs text-muted-foreground mt-1">{item.supplier}</div>}
                  <div className="text-xs text-muted-foreground mt-1">Used: {item.usedQuantity} · Reorder at: {item.reorderLevel}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ─── Dialogs ─── */}
      <Dialog open={showOilForm} onOpenChange={setShowOilForm}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editOilId !== null ? "Edit Oil" : "Add Fragrance Oil"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">{oilF("oilName", "Oil Name", "text", "e.g. Bergamot")} {oilF("supplier", "Supplier", "text", "Supplier name")}</div>
            <div className="grid grid-cols-3 gap-4">{oilF("costPrice", "Cost/Unit (₹)", "number", "0")} {oilF("quantityRemaining", "Stock Qty", "number", "0")} {oilF("unit", "Unit", "text", "ml / kg")}</div>
            <div className="grid grid-cols-2 gap-4">{oilF("reorderLevel", "Reorder Level", "number", "100")} {oilF("batchNumber", "Batch No.", "text", "Optional")}</div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowOilForm(false)}>Cancel</Button>
            <Button onClick={handleSaveOil} disabled={!oilForm.oilName}>{editOilId !== null ? "Update" : "Add Oil"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showBottleForm} onOpenChange={setShowBottleForm}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editBottleId !== null ? "Edit Bottle" : "Add Bottle Size"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            {bottleF("bottleSize", "Bottle Size", "text", "e.g. 30ml, 50ml")}
            <div className="grid grid-cols-2 gap-4">{bottleF("availableStock", "Stock Qty", "number", "0")} {bottleF("bottleCost", "Cost per Bottle (₹)", "number", "0")}</div>
            <div className="grid grid-cols-2 gap-4">{bottleF("supplier", "Supplier", "text", "Optional")} {bottleF("reorderLevel", "Reorder Level", "number", "10")}</div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowBottleForm(false)}>Cancel</Button>
            <Button onClick={handleSaveBottle} disabled={!bottleForm.bottleSize}>{editBottleId !== null ? "Update" : "Add Bottle"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showPkgForm} onOpenChange={setShowPkgForm}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editPkgId !== null ? "Edit Packaging" : "Add Packaging Item"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            {pkgF("name", "Item Name", "text", "e.g. Jute Potli, Corrugated Box")}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Select value={pkgForm.category} onValueChange={v => setPkgForm(f => ({ ...f, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PACKAGING_CATEGORIES.map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {pkgF("costPerUnit", "Cost per Unit (₹)", "number", "0")}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {pkgF("stockQuantity", "Stock Qty", "number", "0")}
              {pkgF("reorderLevel", "Reorder Level", "number", "10")}
            </div>
            {pkgF("supplier", "Supplier", "text", "Optional")}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPkgForm(false)}>Cancel</Button>
            <Button onClick={handleSavePkg} disabled={!pkgForm.name}>{editPkgId !== null ? "Update" : "Add Item"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirms */}
      {[
        { id: deleteOilId, name: deleteOilName, setId: setDeleteOilId, onConfirm: handleDeleteOil, label: "oil" },
        { id: deleteBottleId, name: deleteBottleName, setId: setDeleteBottleId, onConfirm: handleDeleteBottle, label: "bottle" },
        { id: deletePkgId, name: deletePkgName, setId: setDeletePkgId, onConfirm: handleDeletePkg, label: "packaging item" },
      ].map(({ id, name, setId, onConfirm, label }) => (
        <AlertDialog key={label} open={id !== null} onOpenChange={open => !open && setId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete "{name}"?</AlertDialogTitle>
              <AlertDialogDescription>This will permanently remove this {label} from your inventory.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={onConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ))}
    </PageTransition>
  );
}
