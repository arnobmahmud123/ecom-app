export type DailyMedSplSummary = {
  spl_version: number;
  published_date: string;
  title: string;
  setid: string;
};

const DAILYMED_BASE = "https://dailymed.nlm.nih.gov/dailymed/services/v2";

export async function fetchDailyMedSplPage({
  page = 1,
  pageSize = 100,
}: {
  page?: number;
  pageSize?: number;
}) {
  const params = new URLSearchParams({
    page: String(Math.max(1, page)),
    pagesize: String(Math.max(1, Math.min(pageSize, 100))),
  });

  const response = await fetch(`${DAILYMED_BASE}/spls.json?${params.toString()}`, {
    headers: {
      "User-Agent": "ShasthoCareBD-Import/1.0 (+reference medicine sync)",
    },
  });

  if (!response.ok) {
    throw new Error(`DailyMed request failed (${response.status})`);
  }

  const payload = (await response.json()) as {
    data?: DailyMedSplSummary[];
    metadata?: {
      total_elements?: number;
      total_pages?: number;
      current_page?: number;
      elements_per_page?: number;
      next_page_url?: string | null;
    };
  };

  return {
    results: payload.data ?? [],
    total: payload.metadata?.total_elements ?? 0,
    totalPages: payload.metadata?.total_pages ?? 0,
    currentPage: payload.metadata?.current_page ?? page,
    pageSize: payload.metadata?.elements_per_page ?? pageSize,
    nextPageUrl: payload.metadata?.next_page_url ?? null,
  };
}
