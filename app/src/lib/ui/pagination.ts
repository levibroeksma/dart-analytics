import type { PageItem } from "@lib/types";

/**
 * The page numbers a pager shows around `page` out of `count`: all of them up
 * to seven, otherwise the first, the last and the current page's neighbours,
 * with an ellipsis for each gap. With an unknown `count`, only `page`.
 */
export function pageItems(page: number, count: number | null): PageItem[] {
  if (count === null) return [page];
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, "…", count];
  if (page >= count - 3) {
    return [1, "…", count - 4, count - 3, count - 2, count - 1, count];
  }
  return [1, "…", page - 1, page, page + 1, "…", count];
}
