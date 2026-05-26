import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, Receipt, Users, Package, Boxes,
  ArrowRightLeft, FileText, LineChart, Plus, Menu, X, Download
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
  { name: "Export", href: "/export", icon: Download },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    location === href || (href !== "/" && location.startsWith(href));

  return (
    <ThemeProvider>
      <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">

        {/* Desktop Sidebar */}
        <aside className="hidden md:flex w-64 flex-col border-r border-border bg-sidebar h-screen sticky top-0 shrink-0">
          <div className="p-6">
            <h1 className="text-xl font-bold tracking-tight">SANC Theory.</h1>
            <p className="text-xs text-muted-foreground mt-1 uppercase tracking-widest">Founder OS</p>
          </div>
          <div className="px-4 mb-4">
            <Button asChild className="w-full justify-start font-sans" size="sm">
              <Link href="/sales/new"><Plus className="mr-2 h-4 w-4" /> New Sale</Link>
            </Button>
          </div>
          <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
            {navItems.map((item) => (
              <Link key={item.name} href={item.href} onClick={() => setMobileOpen(false)}>
                <div className={`flex items-center px-3 py-2 text-sm rounded-md transition-colors cursor-pointer ${
                  isActive(item.href)
                    ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50"
                }`}>
                  <item.icon className={`mr-3 h-4 w-4 shrink-0 ${isActive(item.href) ? "text-primary" : "text-muted-foreground"}`} />
                  {item.name}
                </div>
              </Link>
            ))}
          </nav>
        </aside>

        {/* Mobile Top Bar */}
        <div className="md:hidden fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/90 backdrop-blur-lg flex items-center justify-between px-4 py-3">
          <h1 className="text-base font-bold tracking-tight">SANC Theory.</h1>
          <div className="flex gap-2">
            <Button asChild size="sm" className="h-8 text-xs">
              <Link href="/sales/new"><Plus className="mr-1 h-3.5 w-3.5" />Sale</Link>
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" onClick={() => setMobileOpen(v => !v)}>
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden fixed inset-0 z-40 flex" onClick={() => setMobileOpen(false)}>
            <div className="absolute inset-0 bg-black/50" />
            <div className="relative w-72 bg-sidebar border-r border-border h-full flex flex-col pt-16" onClick={e => e.stopPropagation()}>
              <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
                {navItems.map((item) => (
                  <Link key={item.name} href={item.href} onClick={() => setMobileOpen(false)}>
                    <div className={`flex items-center px-3 py-2.5 text-sm rounded-md transition-colors cursor-pointer ${
                      isActive(item.href)
                        ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                        : "text-sidebar-foreground hover:bg-sidebar-accent/50"
                    }`}>
                      <item.icon className={`mr-3 h-4 w-4 shrink-0 ${isActive(item.href) ? "text-primary" : "text-muted-foreground"}`} />
                      {item.name}
                    </div>
                  </Link>
                ))}
              </nav>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 w-full min-w-0 pt-14 md:pt-0 pb-4 md:pb-0">
          {children}
        </main>

        <Toaster />
      </div>
    </ThemeProvider>
  );
}
