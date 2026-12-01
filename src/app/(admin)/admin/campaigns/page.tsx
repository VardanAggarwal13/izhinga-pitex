import QRCode from "qrcode";
import { adminPage } from "@/lib/auth/admin-page";
import { getReadiness } from "@/server/services/readiness";
import { Campaign } from "@/server/models";
import { ActionButton, ApiForm } from "@/components/admin/ApiForm";
import { Badge, EmptyState, PageHeader, Panel } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

const TONES = { draft: "neutral", live: "good", paused: "warn", ended: "bad" } as const;

export default async function CampaignsPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { selected, campaigns } = await adminPage(searchParams);
  const baseUrl = (process.env.APP_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");

  const campaign = selected ? await Campaign.findById(selected.id) : null;
  const readiness = selected ? await getReadiness(selected.id) : null;
  const sources: string[] = (campaign?.sources as string[]) ?? [];
  const qrs = campaign
    ? await Promise.all(sources.map(async (s) => ({ source: s, url: `${baseUrl}${campaign.slug === (process.env.NEXT_PUBLIC_DEFAULT_CAMPAIGN_SLUG || "pitex") ? "" : `/c/${campaign.slug}`}/?src=${s}`, img: await QRCode.toDataURL(`${baseUrl}${campaign.slug === (process.env.NEXT_PUBLIC_DEFAULT_CAMPAIGN_SLUG || "pitex") ? "" : `/c/${campaign.slug}`}/?src=${s}`, { margin: 1, width: 180 }) })))
    : [];

  return (
    <>
      <PageHeader title="Campaigns" description="Lifecycle, dates, eligibility mode and QR sources." />

      <Panel title="All campaigns">
        <ul>
          {campaigns.map((c) => (
            <li key={c.id} className="flex items-center justify-between border-b border-[#edf1f6] py-3 last:border-0">
              <a href={`/admin/campaigns?c=${c.id}`} className="inline-flex min-h-11 items-center font-semibold underline-offset-2 hover:underline">{c.title}</a>
              <Badge tone={TONES[c.status as keyof typeof TONES]}>{c.status}</Badge>
            </li>
          ))}
        </ul>
        <h3 className="mb-3 mt-5 text-sm font-bold">New campaign</h3>
        <ApiForm
          endpoint="/api/admin/campaigns"
          submitLabel="Create draft"
          successMessage="Draft campaign created."
          resetOnSuccess
          fields={[
            { name: "title", label: "Title", required: true },
            { name: "slug", label: "URL name", required: true, help: "Lowercase letters, numbers and dashes. Visitors use /c/<name>." },
          ]}
        />
      </Panel>

      {campaign && readiness ? (
        <>
          <Panel title={`Status: ${campaign.title}`} className="mt-4">
            <p className="mb-3 flex items-center gap-2 text-sm">Current status <Badge tone={TONES[campaign.status as keyof typeof TONES]}>{campaign.status}</Badge>{campaign.pauseReason ? <span className="text-xs text-slate-500">({campaign.pauseReason})</span> : null}</p>
            {!readiness.ready && campaign.status !== "ended" ? (
              <p className="mb-3 rounded-xl bg-[#fff6e5] p-3 text-sm text-[#8a5a00]">Not ready to go live. Missing: {readiness.missing.join(", ")}.</p>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {campaign.status === "draft" ? <ActionButton endpoint={`/api/admin/campaigns/${selected!.id}`} body={{ status: "live" }} label="Go live" confirm="Go live? Participants can register and spin immediately." /> : null}
              {campaign.status === "live" ? <ActionButton endpoint={`/api/admin/campaigns/${selected!.id}`} body={{ status: "paused" }} label="Pause campaign" confirm="Pause the campaign? Nobody can spin until you resume." /> : null}
              {campaign.status === "paused" ? <ActionButton endpoint={`/api/admin/campaigns/${selected!.id}`} body={{ status: "live" }} label="Resume" confirm="Resume the campaign?" /> : null}
              {campaign.status === "live" || campaign.status === "paused" ? <ActionButton danger endpoint={`/api/admin/campaigns/${selected!.id}`} body={{ status: "ended" }} label="End campaign" confirm="End the campaign permanently? This cannot be undone." /> : null}
            </div>
          </Panel>

          <Panel title="Details" className="mt-4">
            <ApiForm
              endpoint={`/api/admin/campaigns/${selected!.id}`}
              method="PATCH"
              submitLabel="Save details"
              initial={{
                title: campaign.title,
                startAt: campaign.startAt?.toISOString(),
                endAt: campaign.endAt?.toISOString(),
                eligibilityMode: campaign.eligibilityMode,
                claimExpiryDays: campaign.claimExpiryDays,
                sources: sources.join(", "),
              }}
              fields={[
                { name: "title", label: "Title", type: "text" },
                { name: "startAt", label: "Starts (IST)", type: "datetime-ist" },
                { name: "endAt", label: "Ends (IST)", type: "datetime-ist" },
                {
                  name: "eligibilityMode",
                  label: "How participants unlock the wheel",
                  type: "select",
                  options: [
                    { value: "staff_checkin", label: "Stall staff confirm a check-in" },
                    { value: "free_checkin", label: "Free check-in (participant taps)" },
                  ],
                },
                { name: "claimExpiryDays", label: "Reward valid for (days)", type: "number" },
                { name: "sources", label: "QR sources", type: "list", help: "Comma separated, for example stall-a, stall-b, poster" },
              ]}
            />
          </Panel>

          <Panel title="QR codes" className="mt-4">
            <p className="mb-3 text-sm text-slate-600">One QR per source. Print the final QR only after the domain, terms, rewards and eligibility are approved.</p>
            {qrs.length === 0 ? <EmptyState>Add at least one source above.</EmptyState> : null}
            <div className="grid gap-4 sm:grid-cols-3">
              {qrs.map((q) => (
                <figure key={q.source} className="rounded-xl border border-[#e4eaf2] p-3 text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={q.img} alt={`QR for ${q.source}`} width={180} height={180} className="mx-auto" />
                  <figcaption className="mt-2 break-all text-xs"><b>{q.source}</b><br />{q.url}</figcaption>
                </figure>
              ))}
            </div>
          </Panel>
        </>
      ) : null}
    </>
  );
}
