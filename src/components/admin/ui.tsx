import type { ReactNode } from "react";

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-[-0.03em] leading-[1.12] text-slate-900 md:text-[1.875rem]">{title}</h1>
        {description ? <p className="mt-1 max-w-[60ch] text-sm text-slate-500">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`panel-3d min-w-0 p-5 ${className}`}>
      {title ? <h2 className="mb-3 text-base font-extrabold tracking-tight text-[#141b33]">{title}</h2> : null}
      {children}
    </section>
  );
}

const KPI_TONES = {
  blue: { a: "#52bcff", b: "#1587f6", s: "rgba(21,135,246,.55)" },
  pink: { a: "#ff8fb8", b: "#ca0859", s: "rgba(202,8,89,.5)" },
  violet: { a: "#a58bff", b: "#6a47e0", s: "rgba(106,71,224,.5)" },
  teal: { a: "#4fd6c4", b: "#0e8f82", s: "rgba(14,143,130,.5)" },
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
    <div className="panel-3d relative min-w-0 overflow-hidden p-5">
      <div className="kpi-bar absolute inset-x-0 top-0" aria-hidden="true" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm font-medium text-slate-500">{label}</div>
          <div className="mt-2 text-[2rem] font-extrabold leading-none tracking-tight text-[#141b33]">{value}</div>
        </div>
        {icon ? (
          <span className="tile-3d !h-11 !w-11 !rounded-[14px]" aria-hidden="true" style={{ ["--tile-a" as string]: t.a, ["--tile-b" as string]: t.b, ["--tile-shadow" as string]: t.s }}>
            {icon}
          </span>
        ) : null}
      </div>
      {hint ? <p className="mt-3 text-xs leading-snug text-slate-500">{hint}</p> : null}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl bg-[#f1f6fc] p-6 text-center text-sm text-slate-500 shadow-[inset_0_2px_4px_rgba(37,49,76,.06)]">{children}</p>;
}

export function Badge({ tone = "neutral", children }: { tone?: "neutral" | "good" | "warn" | "bad" | "info"; children: ReactNode }) {
  const tones = {
    neutral: "bg-slate-100 text-slate-700",
    good: "bg-[#e3f6ee] text-[#137056]",
    warn: "bg-[#fff3d9] text-[#8a5a00]",
    bad: "bg-[#fdecf3] text-[#a0073f]",
    info: "bg-[#e6f3ff] text-[#0f6fcf]",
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
              <th key={c} scope="col" className="whitespace-nowrap border-b border-[#e3eaf4] px-2.5 py-3 text-xs font-semibold text-slate-500">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((cell, j) => (
                <td key={j} className="whitespace-nowrap border-b border-[#eef2f8] px-2.5 py-3">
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

export const fieldClass = "field-3d mt-1.5 min-h-11 w-full px-3 py-2 text-sm text-[#141b33] placeholder:text-[#666CA3]";
export const btnPrimary = "btn-3d !min-h-11 !px-5 !py-2 text-sm";
export const btnGhost = "btn-glass !min-h-11 !px-4 !py-2 text-sm";
