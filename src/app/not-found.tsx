import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center text-center">
      <h2 className="text-2xl font-semibold">Page Not Found</h2>
      <p className="mt-2 text-sm text-slate-500">The requested page could not be located.</p>
      <Button asChild className="mt-5">
        <Link href="/">Back to Home</Link>
      </Button>
    </div>
  );
}
