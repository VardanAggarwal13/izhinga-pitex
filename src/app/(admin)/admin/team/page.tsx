import { adminPage } from "@/lib/auth/admin-page";
import { Campaign, StaffUser } from "@/server/models";
import { ActionButton, ApiForm } from "@/components/admin/ApiForm";
import { Badge, DataTable, PageHeader, Panel } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { ctx, campaigns } = await adminPage(searchParams);
  const users = await StaffUser.find({}).sort({ createdAt: 1 }).limit(200);
  const nameOf = new Map((await Campaign.find({})).map((c) => [String(c._id), c.title as string]));
  return (
    <>
      <PageHeader title="Team" description="Admins manage everything. Staff can only check in participants and redeem rewards at the stall." />
      <Panel>
        <DataTable
          columns={["Name", "Email", "Role", "Campaigns", "MFA", "Status", "Actions"]}
          rows={users.map((u) => {
            const id = String(u._id);
            const self = id === ctx.staffId;
            return [
              u.name ?? "—",
              u.email,
              <Badge key="r" tone={u.role === "admin" ? "info" : "neutral"}>{u.role}</Badge>,
              u.role === "admin" ? "All" : (u.campaignScopes ?? []).map((c: unknown) => nameOf.get(String(c)) ?? "?").join(", ") || "None",
              u.mfaEnabled ? <Badge key="m" tone="good">On</Badge> : <Badge key="m" tone="warn">Not set up</Badge>,
              u.active ? <Badge key="s" tone="good">Active</Badge> : <Badge key="s" tone="bad">Disabled</Badge>,
              self ? (
                <span key="a" className="text-xs text-slate-500">You</span>
              ) : (
                <span key="a" className="flex flex-wrap gap-2">
                  {u.active ? (
                    <ActionButton endpoint={`/api/admin/team/${id}`} body={{ action: "disable" }} label="Disable" danger confirm={`Disable ${u.email}? They are signed out immediately.`} />
                  ) : (
                    <ActionButton endpoint={`/api/admin/team/${id}`} body={{ action: "enable" }} label="Enable" />
                  )}
                  <ActionButton endpoint={`/api/admin/team/${id}`} body={{ action: "role", role: u.role === "admin" ? "staff" : "admin" }} label={u.role === "admin" ? "Make staff" : "Make admin"} confirm="Change this person's role? They are signed out." />
                  <ActionButton endpoint={`/api/admin/team/${id}`} body={{ action: "reset_mfa" }} label="Reset MFA" confirm="Reset their authenticator? They must set it up again at next sign-in." />
                </span>
              ),
            ];
          })}
        />
      </Panel>

      <Panel title="Add a team member" className="mt-4">
        <p className="mb-3 text-sm text-slate-600">Set a first password (12+ characters) and share it privately. They set up an authenticator app at first sign-in.</p>
        <ApiForm
          endpoint="/api/admin/team"
          submitLabel="Create account"
          successMessage="Account created."
          resetOnSuccess
          initial={{ role: "staff" }}
          fields={[
            { name: "name", label: "Name" },
            { name: "email", label: "Email", type: "email", required: true },
            { name: "password", label: "First password", type: "password", required: true },
            { name: "role", label: "Role", type: "select", options: [{ value: "staff", label: "Stall staff" }, { value: "admin", label: "Admin" }] },
            ...(campaigns.length === 1
              ? []
              : []),
          ]}
          extraBody={campaigns.length === 1 ? { campaignScopes: [campaigns[0].id] } : {}}
        />
        {campaigns.length > 1 ? <p className="mt-2 text-xs text-slate-500">Multiple campaigns exist: staff accounts start with no campaign access; contact a developer to scope them.</p> : null}
      </Panel>
    </>
  );
}
