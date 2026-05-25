import { PageTransition } from "@/components/page-transition";
import { useListProducts } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function Products() {
  const { data: products, isLoading } = useListProducts();

  return (
    <PageTransition className="p-6 md:p-10 max-w-[1600px] mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Collection</h1>
        <p className="text-muted-foreground mt-2">Perfume catalog and pricing.</p>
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
          <div className="col-span-full text-center text-muted-foreground py-12">
            No products defined.
          </div>
        ) : (
          products?.map((product) => (
            <Card key={product.id} className="bg-card/50 backdrop-blur-sm border-border overflow-hidden group hover:border-primary/50 transition-colors">
              <CardHeader className="pb-2">
                <CardTitle className="flex justify-between items-center">
                  <span>{product.name}</span>
                  <span className="text-xs font-normal text-muted-foreground uppercase tracking-widest">{product.category}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground mb-6 line-clamp-2">
                  {product.description || "A signature fragrance."}
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">20ml</span>
                    <span className="font-mono">${product.sellingPrice20ml}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">30ml</span>
                    <span className="font-mono">${product.sellingPrice30ml}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">50ml</span>
                    <span className="font-mono">${product.sellingPrice50ml}</span>
                  </div>
                </div>
                <div className="mt-6 pt-4 border-t border-border flex justify-between items-center text-xs text-muted-foreground">
                  <span>Total Sold: {product.totalSold || 0}</span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </PageTransition>
  );
}
