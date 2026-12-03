/** Loading placeholder shaped like a filter bar plus a table, shown while a data page is being prepared. */
export function TablePageSkeleton({ cards = 0 }: { cards?: number }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-56 skeleton rounded-xl" />
      {cards > 0 ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: cards }, (_, i) => <div key={i} className="card-3d skeleton h-24" />)}
        </div>
      ) : null}
      <div className="card-3d space-y-3 p-5">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-10 rounded-2xl" />)}
        </div>
        <div className="space-y-2 pt-2">
          {Array.from({ length: 8 }, (_, i) => <div key={i} className="skeleton h-9 rounded-xl" />)}
        </div>
      </div>
    </div>
  );
}
