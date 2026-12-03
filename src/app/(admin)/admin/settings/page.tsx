import { adminPage } from "@/lib/auth/admin-page";
import { Campaign } from "@/server/models";
import { ApiForm } from "@/components/admin/ApiForm";
import { Badge, EmptyState, PageHeader, Panel } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { selected } = await adminPage(searchParams);
  if (!selected) return <EmptyState>No campaign yet.</EmptyState>;
  const c = await Campaign.findById(selected.id);
  return (
    <>
      <PageHeader title="Settings" description={`Branding, consent and support for ${selected.title}`} />
      <Panel title="Consent, privacy and support">
        <ApiForm
          endpoint={`/api/admin/campaigns/${selected.id}`}
          method="PATCH"
          initial={{ termsVersion: c?.termsVersion, termsUrl: c?.termsUrl, privacyUrl: c?.privacyUrl, supportContact: c?.supportContact }}
          fields={[
            { name: "termsVersion", label: "Terms version", help: "Shown with each participant's consent record, for example v1" },
            { name: "termsUrl", label: "Campaign terms URL", type: "url", help: "https:// only" },
            { name: "privacyUrl", label: "Privacy notice URL", type: "url", help: "https:// only" },
            { name: "supportContact", label: "Support contact", help: "Phone, email or 'ask the stall team'" },
          ]}
        />
      </Panel>
      <Panel title="Official links (optional promotions)" className="mt-4">
        <ApiForm
          endpoint={`/api/admin/campaigns/${selected.id}`}
          method="PATCH"
          initial={{ "links.instagram": c?.links?.instagram, "links.facebook": c?.links?.facebook, "links.app": c?.links?.app, "links.rating": c?.links?.rating }}
          fields={[
            { name: "links.instagram", label: "Instagram URL", type: "url" },
            { name: "links.facebook", label: "Facebook URL", type: "url" },
            { name: "links.app", label: "App download URL", type: "url" },
            { name: "links.rating", label: "Google Play rating URL", type: "url" },
          ]}
        />
        <p className="mt-2 text-xs text-slate-500">These are visible but optional and never affect eligibility. Leave blank to show &ldquo;Coming soon&rdquo;.</p>
      </Panel>
      <Panel title="Integrations" className="mt-4">
        <ul className="text-sm">
          <li className="flex items-center justify-between border-b border-[#edf1f6] py-2.5">iZ Coins (₹100) service <Badge tone="warn">Not connected</Badge></li>
          <li className="flex items-center justify-between py-2.5">300 iZ Coins coupon service <Badge tone="warn">Not connected</Badge></li>
        </ul>
        <p className="mt-2 text-xs text-slate-500">Integrations are configured with environment variables by a developer (see the README).</p>
      </Panel>
    </>
  );
}
