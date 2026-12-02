import type { ReactNode } from "react";

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="t-h1 text-navy">{title}</h1>
        {description ? <p className="mt-1 max-w-[60ch] text-sm text-body">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`card-3d min-w-0 p-5 ${className}`}>
      {title ? <h2 className="t-h3 mb-3 text-navy">{title}</h2> : null}
      {children}
    </section>
  );
}

const KPI_TONES = {
  blue: { a: "var(--color-brand-sky)", b: "var(--color-brand-blue)", s: "color-mix(in srgb, var(--color-brand-blue) 55%, transparent)" },
  pink: { a: "color-mix(in srgb, var(--color-brand-pink) 60%, white)", b: "var(--color-brand-pink)", s: "color-mix(in srgb, var(--color-brand-pink) 50%, transparent)" },
  violet: { a: "color-mix(in srgb, var(--color-brand-purple) 60%, white)", b: "var(--color-brand-purple)", s: "color-mix(in srgb, var(--color-brand-purple) 50%, transparent)" },
  teal: { a: "color-mix(in srgb, var(--color-brand-aqua) 60%, white)", b: "var(--color-brand-aqua)", s: "color-mix(in srgb, var(--color-brand-aqua) 50%, transparent)" },
} as const;

export function KpiCard({
  label,
  value,
  hint,
  icon,
  tone = "blue",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  tone?: keyof typeof KPI_TONES;
}) {
  const t = KPI_TONES[tone];
  return (
    <div className="card-3d relative min-w-0 overflow-hidden p-5">
      <div className="kpi-bar absolute inset-x-0 top-0" aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-medium text-body">{label}</div>
          <div className="mt-2 text-[2rem] font-extrabold leading-none tracking-tight text-navy">{value}</div>
        </div>
        {icon ? (
          <span className="tile-3d !h-11 !w-11 !rounded-[14px]" aria-hidden="true" style={{ ["--tile-a" as string]: t.a, ["--tile-b" as string]: t.b, ["--tile-shadow" as string]: t.s }}>
            {icon}
          </span>
        ) : null}
      </div>
      {hint ? <p className="mt-3 text-xs leading-snug text-body">{hint}</p> : null}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl bg-surface p-6 text-center text-sm text-body shadow-[inset_0_2px_4px_rgba(37,49,76,.06)]">{children}</p>;
}

export function Badge({ tone = "neutral", children }: { tone?: "neutral" | "good" | "warn" | "bad" | "info"; children: ReactNode }) {
  const tones = {
    neutral: "bg-line text-body",
    good: "bg-success-tint text-success-ink",
    warn: "bg-warn-tint text-warn-ink",
    bad: "bg-danger-tint text-danger-ink",
    info: "bg-blue-tint text-blue-ink",
  } as const;
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold shadow-[inset_0_1px_0_rgba(255,255,255,.7)] ${tones[tone]}`}>{children}</span>;
}

export function DataTable({ columns, rows, empty = "No records yet." }: { columns: string[]; rows: ReactNode[][]; empty?: string }) {
  if (rows.length === 0) return <EmptyState>{empty}</EmptyState>;
  return (
    <div className="overflow-x-auto">
      <table className="row-hover w-full border-collapse text-left text-sm">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c} scope="col" className="whitespace-nowrap border-b border-line px-2.5 py-3 text-xs font-semibold text-body">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((cell, j) => (
                <td key={j} className="whitespace-nowrap border-b border-line px-2.5 py-3">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export { fieldClass } from "@/components/ui/form";
export const btnPrimary = "btn-cta btn-sm";
export const btnGhost = "btn-outline btn-sm";
