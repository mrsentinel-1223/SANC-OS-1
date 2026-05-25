import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Receipt,
  Users,
  Package,
  Boxes,
  ArrowRightLeft,
  FileText,
  LineChart,
  Plus
} from "lucide-react";
import { Button } from "./ui/button";
import { ThemeProvider } from "./theme-provider";
import { Toaster } from "./ui/toaster";

const navItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Sales", href: "/sales", icon: Receipt },
  { name: "Customers", href: "/customers", icon: Users },
  { name: "Products", href: "/products", icon: Package },
  { name: "Inventory", href: "/inventory", icon: Boxes },
  { name: "Cash & Bank", href: "/transactions", icon: ArrowRightLeft },
  { name: "Invoices", href: "/invoices", icon: FileText },
  { name: "Analytics", href: "/analytics", icon: LineChart },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  return (
    <ThemeProvider>
      <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex w-64 flex-col border-r border-border bg-sidebar h-screen sticky top-0">
          <div className="p-6">
            <h1 className="text-xl font-bold tracking-tight">SANC Theory.</h1>
            <p className="text-xs text-muted-foreground mt-1 uppercase tracking-widest">Founder OS</p>
          </div>

          <div className="px-4 mb-4">
            <Button asChild className="w-full justify-start font-sans" size="sm">
              <Link href="/sales/new">
                <Plus className="mr-2 h-4 w-4" /> New Sale
              </Link>
            </Button>
          </div>

          <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
              return (
                <Link key={item.name} href={item.href}>
                  <div
                    className={`flex items-center px-3 py-2 text-sm rounded-md transition-colors cursor-pointer ${
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                        : "text-sidebar-foreground hover:bg-sidebar-accent/50"
                    }`}
                  >
                    <item.icon className={`mr-3 h-4 w-4 ${isActive ? "text-primary" : "text-muted-foreground"}`} />
                    {item.name}
                  </div>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 w-full max-w-full pb-20 md:pb-0">
          {children}
        </main>

        {/* Mobile Bottom Nav */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 border-t border-border bg-background/80 backdrop-blur-lg z-50">
          <nav className="flex items-center justify-around p-2">
            {navItems.slice(0, 4).map((item) => {
              const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
              return (
                <Link key={item.name} href={item.href}>
                  <div className={`flex flex-col items-center p-2 rounded-lg ${isActive ? "text-primary" : "text-muted-foreground"}`}>
                    <item.icon className="h-5 w-5" />
                    <span className="text-[10px] mt-1">{item.name}</span>
                  </div>
                </Link>
              );
            })}
            <Link href="/sales/new">
              <div className="flex flex-col items-center p-2 text-primary">
                <div className="bg-primary text-primary-foreground p-2 rounded-full -mt-6 shadow-lg shadow-primary/20">
                  <Plus className="h-5 w-5" />
                </div>
                <span className="text-[10px] mt-1 font-medium">New</span>
              </div>
            </Link>
          </nav>
        </div>
        <Toaster />
      </div>
    </ThemeProvider>
  );
}
