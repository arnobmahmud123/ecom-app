"use client";

import Link from "next/link";
import {
  Activity,
  BarChart3,
  Boxes,
  Building2,
  FileClock,
  FlaskConical,
  Image,
  LayoutDashboard,
  Package,
  PillBottle,
  Receipt,
  ShieldQuestion,
  Tags,
  Users,
  Wallpaper,
} from "lucide-react";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const links = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Boxes },
  { href: "/admin/brands", label: "Brands", icon: FlaskConical },
  { href: "/admin/generics", label: "Generics", icon: ShieldQuestion },
  { href: "/admin/companies", label: "Companies", icon: Building2 },
  { href: "/admin/suppliers", label: "Suppliers", icon: Users },
  { href: "/admin/purchases", label: "Purchases", icon: Receipt },
  { href: "/admin/inventory/batches", label: "Batches", icon: FileClock },
  { href: "/admin/inventory/ledger", label: "Stock Ledger", icon: Activity },
  { href: "/admin/orders", label: "Orders", icon: Package },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/coupons", label: "Coupons", icon: Tags },
  { href: "/admin/banners", label: "Banners", icon: Wallpaper },
  { href: "/admin/imports", label: "Imports", icon: FileClock },
  { href: "/admin/catalog-review", label: "Catalog Review", icon: PillBottle },
  { href: "/admin/prescriptions", label: "Prescription Queue", icon: ShieldQuestion },
  { href: "/admin/content/images", label: "Image Review", icon: Image },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
] as const;

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-screen w-72 flex-col border-r border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-950 lg:flex">
      <Link href="/admin" className="mb-6 rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-4 text-lg font-bold text-emerald-800 dark:border-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-300">
        ShasthoCare Admin
      </Link>
      <nav className="space-y-1 overflow-y-auto pr-1">
        {links.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(`${item.href}/`));

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition-colors",
                active
                  ? "bg-emerald-50 text-emerald-900 shadow-sm dark:bg-emerald-950/40 dark:text-emerald-200"
                  : "text-slate-700 hover:bg-slate-50 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
