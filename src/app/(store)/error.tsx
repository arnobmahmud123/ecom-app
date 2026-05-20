"use client";

import { Button } from "@/components/ui/button";

export default function StoreError({ reset }: { reset: () => void }) {
  return (
    <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-900 dark:bg-rose-950/20">
      <h2 className="text-lg font-semibold text-rose-700 dark:text-rose-300">Something went wrong</h2>
      <p className="mt-2 text-sm text-rose-600 dark:text-rose-200">Please retry loading this page.</p>
      <Button className="mt-4" variant="danger" onClick={() => reset()}>
        Retry
      </Button>
    </div>
  );
}
