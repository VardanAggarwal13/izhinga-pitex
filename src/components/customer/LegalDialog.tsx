"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export type LegalKind = "terms" | "privacy";

const TITLES: Record<LegalKind, string> = { terms: "Campaign Terms", privacy: "Privacy Notice" };

/** The clauses are loaded only when someone opens the pop-up, so they add nothing to the registration screen's first load. */
const Clauses = dynamic(() => import("./LegalClauses"), {
  loading: () => (
    <div className="space-y-3" aria-hidden="true">
      <div className="skeleton h-5 w-2/5 rounded-full" />
      <div className="skeleton h-16 w-full rounded-2xl" />
      <div className="skeleton h-5 w-1/3 rounded-full" />
      <div className="skeleton h-16 w-full rounded-2xl" />
    </div>
  ),
});

/** Start downloading the clauses (call when the visitor is likely to open one), so the pop-up fills instantly. */
export function preloadLegal() {
  void import("./LegalClauses");
}

/**
 * The campaign terms or privacy notice in a pop-up, so the visitor never leaves the registration form. It is the browser's
 * own dialog, which gives a focus trap, Escape to close and a page behind that cannot be tabbed into. On phones it rises
 * from the bottom as a sheet; on laptops it is a centred card.
 */
export function LegalDialog({ kind, onClose }: { kind: LegalKind | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const shown: LegalKind = kind ?? "terms"; // the dialog is hidden while closed, so the fallback is never seen

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (kind && !d.open) d.showModal();
    if (!kind && d.open) d.close();
  }, [kind]);

  // The page behind does not scroll while the pop-up is open.
  useEffect(() => {
    if (!kind) return;
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = before;
    };
  }, [kind]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="legal-dialog-title"
      onClose={onClose}
      onClick={(e) => {
        // A click on the dimmed area (the dialog element itself, outside the card) closes it.
        if (e.target === ref.current) onClose();
      }}
      className="legal-dialog m-0 mt-auto h-auto max-h-[88dvh] w-full max-w-none flex-col overflow-hidden rounded-t-[1.75rem] border-0 bg-white p-0 text-left shadow-[0_-18px_60px_-12px_rgba(30,20,100,0.45)] backdrop:bg-navy/55 open:flex sm:m-auto sm:max-h-[85dvh] sm:max-w-[40rem] sm:rounded-[1.75rem] sm:shadow-[0_30px_80px_-20px_rgba(30,20,100,0.55)]"
    >
      <div className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-7">
        <h2 id="legal-dialog-title" className="t-h3 text-navy">
          {TITLES[shown]}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-blue-tint text-navy transition-colors hover:bg-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-7">{kind ? <Clauses kind={shown} /> : null}</div>
      <div className="shrink-0 border-t border-line bg-white px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-7 sm:pb-4">
        <button type="button" onClick={onClose} className="btn-cta !mt-0 block w-full">
          Close
        </button>
      </div>
    </dialog>
  );
}
