import { MedicineCatalogBrowser } from "@/components/store/medicine-catalog-browser";

type MedicinesPageProps = {
  searchParams: Promise<{
    q?: string;
    source?: string;
    page?: string;
  }>;
};

export const metadata = {
  title: "Bangladesh Medicines",
};

export default async function MedicinesPage({ searchParams }: MedicinesPageProps) {
  const params = await searchParams;

  return (
    <MedicineCatalogBrowser
      title="Bangladesh Medicines"
      subtitle="Browse published Bangladesh medicine records from official manufacturers, MedEx, and verified pharmacy sources tracked in the registry."
      basePath="/medicines"
      query={params.q ?? ""}
      source={params.source}
      page={Number(params.page ?? 1)}
    />
  );
}
