import Link from "next/link";
import { Bell, Search, Store, UserRound } from "lucide-react";

import { auth } from "@/auth";
import { LogoutButton } from "@/components/auth/logout-button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Input } from "@/components/ui/input";

export async function AdminHeader() {
  const session = await auth();

  return (
    <div className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md dark:border-slate-700 dark:bg-slate-950/90 sm:px-6">
      <div className="flex items-center gap-3">
        <div className="relative hidden flex-1 md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-300" />
          <Input className="pl-9 dark:bg-slate-900" placeholder="Search products, orders, customers..." />
        </div>

        {session?.user ? (
          <div className="hidden text-right md:block">
            <p className="text-sm font-medium text-slate-950 dark:text-white">{session.user.name}</p>
            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-300">{session.user.role}</p>
          </div>
        ) : null}

        <button
          type="button"
          className="rounded-md border border-slate-300 p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <Bell className="h-4 w-4" />
        </button>
        <ButtonLink href="/admin/profile" label="Profile" icon={UserRound} />
        <ButtonLink href="/" label="Storefront" icon={Store} />
        <ThemeToggle />
        <LogoutButton redirectTo="/login" label="Logout" />
      </div>
    </div>
  );
}

function ButtonLink({
  href,
  label,
  icon: Icon,
}: {
  href: string;
  label: string;
  icon: typeof UserRound;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800"
    >
      <Icon className="h-4 w-4" />
      <span className="hidden sm:inline">{label}</span>
    </Link>
  );
}
