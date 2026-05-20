import { StoreFooter } from "@/components/layout/store-footer";
import { StoreHeader } from "@/components/layout/store-header";

export const dynamic = "force-dynamic";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <StoreHeader />
      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">{children}</main>
      <StoreFooter />
    </div>
  );
}
