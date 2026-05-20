export type PaginationArgs = {
  page?: number;
  pageSize?: number;
};

export const DEFAULT_PAGE_SIZE = 12;

export function getPagination({ page = 1, pageSize = DEFAULT_PAGE_SIZE }: PaginationArgs) {
  const safePage = Number.isNaN(page) || page < 1 ? 1 : page;
  const safePageSize = Number.isNaN(pageSize) || pageSize < 1 ? DEFAULT_PAGE_SIZE : pageSize;

  return {
    page: safePage,
    pageSize: safePageSize,
    skip: (safePage - 1) * safePageSize,
    take: safePageSize,
  };
}
