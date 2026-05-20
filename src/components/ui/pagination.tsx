import Link from "next/link";

import { Button } from "@/components/ui/button";

type AppPaginationProps = {
  page: number;
  totalPages: number;
  hrefBuilder: (nextPage: number) => string;
};

export function AppPagination({ page, totalPages, hrefBuilder }: AppPaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <div className="mt-6 flex items-center justify-between">
      <Button asChild variant="outline" aria-disabled={page <= 1} className={page <= 1 ? "pointer-events-none opacity-60" : ""}>
        <Link href={hrefBuilder(page - 1)} aria-disabled={page <= 1}>
          Previous
        </Link>
      </Button>
      <p className="text-sm text-slate-500">
        Page {page} of {totalPages}
      </p>
      <Button
        asChild
        variant="outline"
        aria-disabled={page >= totalPages}
        className={page >= totalPages ? "pointer-events-none opacity-60" : ""}
      >
        <Link href={hrefBuilder(page + 1)} aria-disabled={page >= totalPages}>
          Next
        </Link>
      </Button>
    </div>
  );
}
