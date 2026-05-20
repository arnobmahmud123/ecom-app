import Link from "next/link";
import { ShieldCheck, Truck, Clock4 } from "lucide-react";

import { Button } from "@/components/ui/button";

export function HeroBanner() {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-700 via-teal-600 to-cyan-700 px-6 py-10 text-white shadow-xl sm:px-10 sm:py-12">
      <div className="absolute -left-10 top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
      <div className="absolute -right-10 -top-10 h-52 w-52 rounded-full bg-lime-200/20 blur-3xl" />
      <div className="absolute bottom-6 right-20 h-32 w-32 rounded-full bg-cyan-200/20 blur-2xl" />

      <div className="relative grid gap-6 md:grid-cols-[1.35fr_0.8fr] md:items-end">
        <div className="space-y-4">
          <p className="inline-flex rounded-full bg-white/20 px-3 py-1 text-xs font-medium tracking-wide text-white/95">
            Bangladesh ePharma Platform
          </p>
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">
            Trusted Medicine Delivery with Prescription-Safe Pharmacy Workflow
          </h1>
          <p className="bangla text-sm font-medium text-emerald-100">প্রয়োজনীয় ওষুধ, নিরাপদ যাচাই, দ্রুত ডেলিভারি</p>
          <p className="max-w-2xl text-sm text-emerald-50 sm:text-base">
            Search by brand, generic, indication, dosage form, or company and order with pharmacist-reviewed handling.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              asChild
              className="bg-slate-950 text-white shadow-lg hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-100"
            >
              <Link href="/search">Shop Medicines</Link>
            </Button>
            <Button asChild variant="outline" className="border-white/40 text-white hover:bg-white/10">
              <Link href="/offers">View Offers</Link>
            </Button>
          </div>
        </div>

        <div className="surface-glass animate-fade-up rounded-2xl border border-white/70 p-4 text-sm text-slate-900 shadow-lg md:justify-self-end dark:border-white/15 dark:text-slate-100">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 text-emerald-700 dark:text-emerald-300" />
              <p className="font-medium text-slate-900 dark:text-slate-100">Licensed pharmacist verification for prescription orders</p>
            </div>
            <div className="flex items-start gap-3">
              <Truck className="mt-0.5 h-4 w-4 text-cyan-700 dark:text-cyan-300" />
              <p className="font-medium text-slate-900 dark:text-slate-100">Fast fulfillment with stock-backed batch tracking</p>
            </div>
            <div className="flex items-start gap-3">
              <Clock4 className="mt-0.5 h-4 w-4 text-amber-700 dark:text-amber-300" />
              <p className="font-medium text-slate-900 dark:text-slate-100">Live inventory, FEFO dispatch, expiry-aware operations</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
