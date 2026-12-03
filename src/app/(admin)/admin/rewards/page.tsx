import { adminPage } from "@/lib/auth/admin-page";
import { Campaign, RewardConfig } from "@/server/models";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import { EmptyState, PageHeader, Panel } from "@/components/admin/ui";
import { ApiForm, type Field } from "@/components/admin/ApiForm";

export const dynamic = "force-dynamic";

export default async function RewardsPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { selected } = await adminPage(searchParams);
  if (!selected) return <EmptyState>No campaign yet.</EmptyState>;

  const campaign = await Campaign.findById(selected.id);
  const cfg = await RewardConfig.findOne({ campaignId: selected.id, version: campaign!.configVersion });
  const weights = Object.fromEntries((cfg?.weights ?? new Map()) as Map<string, number>);
  const terms = Object.fromEntries((cfg?.prizeTerms ?? new Map()) as Map<string, string>);

  const fields: Field[] = [
    ...REWARD_LABELS.map((r) => ({ name: `weights.${r.key}`, label: `${r.label} (%)`, type: "number" as const })),
    ...REWARD_LABELS.filter((r) => r.key !== "RETRY").map((r) => ({ name: `prizeTerms.${r.key}`, label: `${r.label}: terms shown to winners`, type: "textarea" as const })),
  ];
  const initial: Record<string, string | number> = {};
  for (const r of REWARD_LABELS) {
    initial[`weights.${r.key}`] = weights[r.key] ?? 0;
    initial[`prizeTerms.${r.key}`] = terms[r.key] ?? "";
  }

  return (
    <>
      <PageHeader title="Rewards" description={`Reward rules version ${campaign!.configVersion}`} />

      <Panel title="Reward percentages">
        <p className="mb-3 text-sm text-body">
          Each batch is 20 spins, so every 5% is one slot: weights must be multiples of 5 and add up to exactly 100. You can change them at any time, even during the event. A saved change applies from the very next spin; people who have already spun keep their result.
        </p>
        <ApiForm
          endpoint="/api/admin/reward-configs"
          fields={fields}
          initial={initial}
          extraBody={{ campaignId: selected.id }}
          submitLabel="Save and apply from the next spin"
          successMessage="Saved. The new percentages apply from the next spin."
          confirm="Apply these percentages from the next spin?"
        />
      </Panel>
    </>
  );
}
