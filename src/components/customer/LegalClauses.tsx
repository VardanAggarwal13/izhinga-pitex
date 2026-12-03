import { PRIVACY_SECTIONS, TERMS_SECTIONS } from "@/components/customer/legalContent";
import type { LegalKind } from "@/components/customer/LegalDialog";

/** The numbered clauses inside the pop-up: the same wording as the /terms and /privacy pages, in a compact list. */
export default function LegalClauses({ kind }: { kind: LegalKind }) {
  const sections = kind === "terms" ? TERMS_SECTIONS : PRIVACY_SECTIONS;
  return (
    <ol className="space-y-5">
      {sections.map((s, i) => (
        <li key={s.title}>
          <h3 className="flex items-center gap-2.5 text-[1rem] font-extrabold leading-tight text-navy">
            <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-blue to-brand-purple text-[0.8125rem] font-extrabold text-white">
              {i + 1}
            </span>
            {s.title}
          </h3>
          <div className="mt-2 space-y-2 text-[0.9375rem] leading-[1.65] text-body sm:pl-[2.375rem] [&_li]:ml-4 [&_li]:list-disc [&_ul]:space-y-1.5">{s.body}</div>
        </li>
      ))}
    </ol>
  );
}
