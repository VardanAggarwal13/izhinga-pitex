import Link from "next/link";

/** Server-rendered pagination links that keep other query params. */
export function Pager({ basePath, params, page, pageSize, total }: { basePath: string; params: Record<string, string | undefined>; page: number; pageSize: number; total: number }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
    q.set("page", String(p));
    return `${basePath}?${q}`;
  };
  return (
    <nav aria-label="Pagination" className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
      <span className="text-body">{total} records · page {page} of {pages}</span>
      <span className="flex gap-2">
        {page > 1 ? <Link className="btn-outline btn-sm" href={href(page - 1)}>Previous</Link> : null}
        {page < pages ? <Link className="btn-outline btn-sm" href={href(page + 1)}>Next</Link> : null}
      </span>
    </nav>
  );
}
