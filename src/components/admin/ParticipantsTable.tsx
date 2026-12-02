"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Eye, EyeOff, X } from "lucide-react";
import { api, ApiError, formatIst } from "@/lib/client/api";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import type { ParticipantDetail, ParticipantRow } from "@/server/services/admin-participants";
import { Badge, btnGhost, EmptyState } from "./ui";
import { useToast } from "./Toaster";

const prize = (k: string | null) => (k ? (REWARD_LABELS.find((r) => r.key === k)?.label ?? k) : "—");
const METHOD: Record<string, string> = { phone: "Mobile", email: "Email", google: "Google" };
const ACTIVITY: Record<string, string> = { instagram: "Instagram", facebook: "Facebook", app: "iZhinga app", rating: "Rating", checkin: "Stall check-in" };
const CLAIM_TONE = { pending: "warn", claimed: "good", expired: "bad", failed: "bad" } as const;

function ClaimBadge({ status }: { status: string }) {
  return <Badge tone={CLAIM_TONE[status as keyof typeof CLAIM_TONE] ?? "neutral"}>{status[0].toUpperCase() + status.slice(1)}</Badge>;
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b border-line py-2 text-sm last:border-0">
      <dt className="text-body">{k}</dt>
      <dd className="min-w-0 break-all text-right font-semibold text-navy">{children}</dd>
    </div>
  );
}

function DetailDialog({ id, name, onClose }: { id: string; name: string; onClose: () => void }) {
  const toast = useToast();
  const [detail, setDetail] = useState<ParticipantDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revealing, setRevealing] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const reveal = useCallback(() => {
    setRevealing(true);
    api<ParticipantDetail>(`/api/admin/participants/${id}?reveal=1`)
      .then((d) => {
        setDetail(d);
        toast.show("Contact revealed. This was recorded in the audit log.");
      })
      .catch((e) => toast.show(e instanceof ApiError ? e.message : "Could not reveal the contact.", "error"))
      .finally(() => setRevealing(false));
  }, [id, toast]);

  useEffect(() => {
    let live = true;
    api<ParticipantDetail>(`/api/admin/participants/${id}`)
      .then((d) => live && setDetail(d))
      .catch((e) => live && setError(e instanceof ApiError ? e.message : "Could not load this participant."));
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      live = false;
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [id, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="pd-title" className="card-3d flex max-h-[92svh] w-full max-w-[40rem] flex-col overflow-hidden !rounded-b-none sm:!rounded-b-[inherit]">
        <header className="flex items-start justify-between gap-3 border-b border-line p-5">
          <div className="min-w-0">
            <h2 id="pd-title" className="t-h2 truncate text-navy">{name}</h2>
            <p className="text-xs text-body">Participant details</p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="grid size-9 shrink-0 place-items-center rounded-lg text-body hover:bg-line">
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <div className="overflow-y-auto p-5">
          {error ? (
            <p role="alert" className="rounded-xl bg-danger-tint p-4 text-sm text-danger-ink">{error}</p>
          ) : !detail ? (
            <div aria-busy="true" aria-label="Loading" className="space-y-3">
              {[0, 1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-9 rounded-xl" />)}
            </div>
          ) : (
            <div className="space-y-6">
              <dl>
                <Row k="Contact">
                  <span className="inline-flex flex-wrap items-center justify-end gap-2">
                    <span className="font-mono">{detail.contact}</span>
                    {detail.contactMasked ? (
                      <button type="button" disabled={revealing} className={`${btnGhost} !min-h-8 !px-2.5 !py-1 text-xs`} onClick={reveal}>
                        <Eye size={13} aria-hidden="true" className="mr-1 inline" />{revealing ? "Revealing…" : "Reveal"}
                      </button>
                    ) : <EyeOff size={14} aria-label="Revealed" className="text-faint" />}
                  </span>
                </Row>
                <Row k="Signed up with">{METHOD[detail.authMethod] ?? detail.authMethod}{detail.identityVerified ? " (verified)" : ""}</Row>
                <Row k="Registered (IST)">{formatIst(detail.registeredAt ?? undefined)}</Row>
                <Row k="Source">{detail.source ?? "—"}</Row>
                <Row k="Checked in (IST)">{detail.eligibleAt ? formatIst(detail.eligibleAt) : "Not yet"}</Row>
                <Row k="Marketing consent">{detail.consent?.marketing ? "Yes" : "No"}</Row>
                <Row k="Terms accepted">{detail.consent?.termsVersion ? detail.consent.termsVersion : "—"}</Row>
              </dl>
              <section>
                <h3 className="mb-2 text-sm font-extrabold text-navy">Activities</h3>
                {detail.activities.length === 0 ? <EmptyState>No activity yet.</EmptyState> : (
                  <ul className="space-y-1.5 text-sm">
                    {detail.activities.map((a, i) => (
                      <li key={i} className="flex items-center justify-between gap-3 rounded-lg bg-surface px-3 py-2">
                        <span className="font-semibold">{ACTIVITY[a.key] ?? a.key}</span>
                        <span className="text-xs text-body">{a.status.replace("_", " ")} · {formatIst(a.at)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <section>
                <h3 className="mb-2 text-sm font-extrabold text-navy">What they won</h3>
                {detail.spins.length === 0 ? <EmptyState>Has not spun yet.</EmptyState> : (
                  <ul className="space-y-1.5 text-sm">
                    {detail.spins.map((s) => (
                      <li key={s.attempt} className="flex items-center justify-between gap-3 rounded-lg bg-surface px-3 py-2">
                        <span className="font-semibold">{prize(s.outcome)}</span>
                        <span className="text-xs text-body">{s.attempt === 1 ? "First spin" : "Bonus spin"} · {formatIst(s.at)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              {detail.claims.length > 0 ? (
                <section>
                  <h3 className="mb-2 text-sm font-extrabold text-navy">Claims</h3>
                  <ul className="space-y-1.5 text-sm">
                    {detail.claims.map((c) => (
                      <li key={c.displayCode} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-surface px-3 py-2">
                        <span><span className="font-mono font-bold">{c.displayCode}</span> <span className="text-body">· {prize(c.type)}</span></span>
                        <span className="flex items-center gap-2 text-xs text-body">
                          <ClaimBadge status={c.status} />
                          {c.claimedAt ? `Claimed ${formatIst(c.claimedAt)}` : c.expiresAt ? `Expires ${formatIst(c.expiresAt)}` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** The participants table. Each row opens a dialog with everything about that person. */
export function ParticipantsTable({ items, empty }: { items: ParticipantRow[]; empty: string }) {
  const [open, setOpen] = useState<ParticipantRow | null>(null);
  const close = useCallback(() => setOpen(null), []);
  if (items.length === 0) return <EmptyState>{empty}</EmptyState>;
  return (
    <>
      <div className="overflow-x-auto">
        <table className="row-hover w-full border-collapse text-left text-sm">
          <thead>
            <tr>
              {["Name", "Contact", "Registered (IST)", "Source", "Activities", "Check-in", "Prize won", "Claim", ""].map((c, i) => (
                <th key={i} scope="col" className="whitespace-nowrap border-b border-line px-2.5 py-3 text-xs font-semibold text-body">{c || <span className="sr-only">Actions</span>}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td className="whitespace-nowrap border-b border-line px-2.5 py-3 font-semibold">{p.name}</td>
                <td className="whitespace-nowrap border-b border-line px-2.5 py-3 font-mono text-[0.8rem]">{p.maskedContact}</td>
                <td className="whitespace-nowrap border-b border-line px-2.5 py-3">{formatIst(p.registeredAt ?? undefined)}</td>
                <td className="whitespace-nowrap border-b border-line px-2.5 py-3">{p.source ?? "—"}</td>
                <td className="whitespace-nowrap border-b border-line px-2.5 py-3">{p.activitiesDone} of 4</td>
                <td className="whitespace-nowrap border-b border-line px-2.5 py-3">{p.eligible ? <Badge tone="good">Checked in</Badge> : <Badge tone="warn">Waiting</Badge>}</td>
                <td className="whitespace-nowrap border-b border-line px-2.5 py-3">{prize(p.outcome)}</td>
                <td className="whitespace-nowrap border-b border-line px-2.5 py-3">{p.claim ? <Badge tone={p.claim.status === "claimed" ? "good" : p.claim.status === "pending" ? "info" : "bad"}>{p.claim.status}</Badge> : "—"}</td>
                <td className="whitespace-nowrap border-b border-line px-2.5 py-3 text-right">
                  <button type="button" className={`${btnGhost} !min-h-8 !px-3 !py-1 text-xs`} onClick={() => setOpen(p)} aria-label={`View ${p.name}`}>View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {open ? <DetailDialog id={open.id} name={open.name} onClose={close} /> : null}
    </>
  );
}
