"use client";

import { Button } from "@/components/ui/button";

export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <div className="rounded-lg border border-rose-200 bg-rose-50 p-6 text-center dark:border-rose-900 dark:bg-rose-950/20">
      <h2 className="text-lg font-semibold text-rose-700 dark:text-rose-300">Admin panel failed to load</h2>
      <Button className="mt-4" variant="danger" onClick={() => reset()}>
        Retry
      </Button>
    </div>
  );
}
