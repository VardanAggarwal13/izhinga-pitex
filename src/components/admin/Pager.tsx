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
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-sm">
      <span className="text-slate-500">{total} records · page {page} of {pages}</span>
      <span className="flex gap-2">
        {page > 1 ? <Link className="min-h-11 rounded-lg border border-[#dbe4ef] bg-white px-4 py-2.5" href={href(page - 1)}>Previous</Link> : null}
        {page < pages ? <Link className="min-h-11 rounded-lg border border-[#dbe4ef] bg-white px-4 py-2.5" href={href(page + 1)}>Next</Link> : null}
      </span>
    </nav>
  );
}
