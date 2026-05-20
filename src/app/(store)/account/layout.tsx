import { auth } from "@/auth";
import { AccountNav } from "@/components/account/account-nav";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  if (!session?.user) {
    return children;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="space-y-4">
        <div className="rounded-3xl border border-slate-200 bg-white/90 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/90">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300">
            Customer Dashboard
          </p>
          <h2 className="mt-2 text-xl font-semibold text-slate-950 dark:text-white">{session.user.name ?? "Customer"}</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Orders, addresses, wishlist, and pharmacy purchase history in one place.
          </p>
        </div>
        <AccountNav />
      </aside>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
