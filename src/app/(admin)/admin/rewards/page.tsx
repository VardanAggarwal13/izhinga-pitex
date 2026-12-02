import mongoose from "mongoose";
import { adminPage } from "@/lib/auth/admin-page";
import { Campaign, Inventory, RewardConfig, Spin } from "@/server/models";
import { REWARD_LABELS } from "@/server/services/campaign-labels";
import { Badge, DataTable, EmptyState, PageHeader, Panel } from "@/components/admin/ui";
import { ApiForm, type Field } from "@/components/admin/ApiForm";

export const dynamic = "force-dynamic";

export default async function RewardsPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { selected } = await adminPage(searchParams);
  if (!selected) return <EmptyState>No campaign yet.</EmptyState>;

  const campaign = await Campaign.findById(selected.id);
  const [cfg, stock, spinCount] = await Promise.all([
    RewardConfig.findOne({ campaignId: selected.id, version: campaign!.configVersion }),
    Inventory.find({ campaignId: selected.id }).sort({ sku: 1 }),
    Spin.countDocuments({ campaignId: new mongoose.Types.ObjectId(selected.id) }),
  ]);
  const locked = spinCount > 0;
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
      <PageHeader title="Rewards & stock" description={`Reward rules version ${campaign!.configVersion}`} />

      <Panel title="Reward rules (first spins)">
        {locked ? (
          <>
            <Badge tone="warn">Locked: spins have started</Badge>
            <div className="mt-3">
              <DataTable
                columns={["Reward", "Weight", "Spins per 20"]}
                rows={REWARD_LABELS.map((r) => [r.label, `${weights[r.key] ?? 0}%`, (weights[r.key] ?? 0) / 5])}
              />
            </div>
            <p className="mt-3 text-xs text-body">Changing rewards after the first spin is not allowed. Create a new campaign for new rules.</p>
          </>
        ) : (
          <>
            <p className="mb-3 text-sm text-body">
              Each batch is 20 spins, so weights must be multiples of 5 and add up to exactly 100. Saving creates a new rules version. Bonus spins (after “Oops! Better luck next time”) stay off until the business approves their rules.
            </p>
            <ApiForm
              endpoint="/api/admin/reward-configs"
              fields={fields}
              initial={initial}
              extraBody={{ campaignId: selected.id }}
              submitLabel="Save as new version"
              successMessage="New reward rules saved."
              confirm="Save these reward rules? They lock once the first spin happens."
            />
          </>
        )}
      </Panel>

      <Panel title="Stock" className="mt-4">
        <DataTable
          columns={["SKU", "Reward", "Available", "Reserved", "Fulfilled"]}
          empty="No stock yet. Add the first delivery below."
          rows={stock.map((s) => [
            s.label ? `${s.label} (${s.sku})` : s.sku,
            REWARD_LABELS.find((r) => r.key === s.outcome)?.label ?? s.outcome,
            <span key={s.sku}>{s.available} {s.available === 0 ? <Badge tone="bad">Out</Badge> : s.available < 10 ? <Badge tone="warn">Low</Badge> : null}</span>,
            s.reserved,
            s.fulfilled,
          ])}
        />
        <h3 className="mb-3 mt-6 text-sm font-bold">Adjust stock (audited)</h3>
        <ApiForm
          endpoint="/api/admin/inventory"
          extraBody={{ campaignId: selected.id }}
          submitLabel="Apply adjustment"
          successMessage="Stock updated."
          resetOnSuccess
          fields={[
            { name: "sku", label: "SKU", required: true, help: "For example GIFT-1" },
            { name: "outcome", label: "Reward", type: "select", options: [{ value: "GIFT", label: "Gift from iZhinga" }, { value: "LUCKY", label: "Lucky iZhinger" }] },
            { name: "label", label: "Display name (optional)" },
            { name: "delta", label: "Change (+ add, − remove)", type: "number", required: true },
            { name: "reason", label: "Reason", required: true, help: "Required; saved in the audit log." },
          ]}
          initial={{ outcome: "GIFT" }}
        />
      </Panel>
    </>
  );
}
