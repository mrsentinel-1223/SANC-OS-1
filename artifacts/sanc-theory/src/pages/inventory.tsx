import { PageTransition } from "@/components/page-transition";
import { useListOils, useListBottles } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Inventory() {
  const { data: oils, isLoading: loadingOils } = useListOils();
  const { data: bottles, isLoading: loadingBottles } = useListBottles();

  return (
    <PageTransition className="p-6 md:p-10 max-w-[1600px] mx-auto space-y-12">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Inventory</h1>
        <p className="text-muted-foreground mt-2">Raw materials and packaging stock.</p>
      </div>

      <div className="space-y-6">
        <h2 className="text-xl font-semibold">Perfume Oils</h2>
        <div className="border border-border rounded-md bg-card/50 backdrop-blur-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead>Oil Name</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Cost/Unit</TableHead>
                <TableHead>Remaining</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loadingOils ? (
                [1, 2].map(i => (
                  <TableRow key={i}><TableCell colSpan={5}><Skeleton className="h-4 w-full" /></TableCell></TableRow>
                ))
              ) : oils?.map((oil) => (
                <TableRow key={oil.id} className="border-border">
                  <TableCell className="font-medium">{oil.oilName}</TableCell>
                  <TableCell className="text-muted-foreground">{oil.supplier}</TableCell>
                  <TableCell className="font-mono">${oil.costPrice}</TableCell>
                  <TableCell className="font-mono">{oil.quantityRemaining} {oil.unit}</TableCell>
                  <TableCell>
                    {oil.quantityRemaining <= oil.reorderLevel ? (
                      <span className="text-amber-500 text-sm font-medium">Low Stock</span>
                    ) : (
                      <span className="text-emerald-500 text-sm font-medium">Healthy</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <div className="space-y-6">
        <h2 className="text-xl font-semibold">Bottles & Packaging</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {loadingBottles ? (
            [1, 2, 3].map(i => <Skeleton key={i} className="h-32 w-full rounded-md" />)
          ) : bottles?.map((bottle) => (
            <Card key={bottle.id} className="bg-card/50 backdrop-blur-sm border-border">
              <CardHeader className="pb-2">
                <CardTitle>{bottle.bottleSize} Bottle</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-mono mb-2">{bottle.availableStock}</div>
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Cost: ${bottle.bottleCost}</span>
                  <span className={bottle.availableStock <= (bottle.reorderLevel || 0) ? "text-amber-500" : ""}>
                    {bottle.availableStock <= (bottle.reorderLevel || 0) ? "Low Stock" : "Healthy"}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

    </PageTransition>
  );
}
