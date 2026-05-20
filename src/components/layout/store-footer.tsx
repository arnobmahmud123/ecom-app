import Link from "next/link";

export function StoreFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <h4 className="font-semibold">ShasthoCare BD</h4>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Bangladesh-focused online pharmacy with safe medicine discovery and inventory-backed fulfillment.
          </p>
        </div>
        <div>
          <h5 className="font-medium">Shop</h5>
          <div className="mt-2 space-y-1 text-sm">
            <Link href="/search" className="block text-slate-600 hover:text-emerald-700 dark:text-slate-300">
              All Medicines
            </Link>
            <Link href="/categories/vitamins-supplements" className="block text-slate-600 hover:text-emerald-700 dark:text-slate-300">
              Vitamins & Supplements
            </Link>
            <Link href="/categories/mother-baby" className="block text-slate-600 hover:text-emerald-700 dark:text-slate-300">
              Mother & Baby
            </Link>
          </div>
        </div>
        <div>
          <h5 className="font-medium">Support</h5>
          <div className="mt-2 space-y-1 text-sm text-slate-600 dark:text-slate-300">
            <p>Hotline: +880 1700-000000</p>
            <p>Email: support@shasthocare.bd</p>
            <p>Dhaka, Bangladesh</p>
          </div>
        </div>
        <div>
          <h5 className="font-medium">Legal</h5>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Prescription medicines are dispensed only after pharmacist verification according to Bangladesh policy.
          </p>
        </div>
      </div>
    </footer>
  );
}
