export function SearchBox({ action, campaignId, q, placeholder = "Search…" }: { action: string; campaignId: string; q?: string; placeholder?: string }) {
  return (
    <form action={action} method="get" className="mb-4 flex gap-2" role="search">
      <input type="hidden" name="c" value={campaignId} />
      <input
        name="q"
        defaultValue={q}
        placeholder={placeholder}
        aria-label="Search"
        className="min-h-11 w-full max-w-sm rounded-lg border border-[#dbe4ef] bg-white px-3 text-sm focus-visible:outline-3 focus-visible:outline-[#1199ff]"
      />
      <button className="min-h-11 rounded-lg border border-[#dbe4ef] bg-white px-4 text-sm font-semibold">Search</button>
    </form>
  );
}
