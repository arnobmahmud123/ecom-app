import { MedicineCatalogBrowser } from "@/components/store/medicine-catalog-browser";

type SearchPageProps = {
  searchParams: Promise<{
    q?: string;
    source?: string;
    page?: string;
  }>;
};

export const metadata = {
  title: "Search Medicines",
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const params = await searchParams;

  return (
    <MedicineCatalogBrowser
      title="Medicine Search"
      subtitle="Search Bangladesh medicines by brand name, generic name, indication, dosage form, company, and verified source."
      basePath="/search"
      query={params.q ?? ""}
      source={params.source}
      page={Number(params.page ?? 1)}
    />
  );
}
