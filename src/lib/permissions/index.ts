export type Role = "admin" | "staff";

export type Action =
  // staff and admin
  | "checkin"
  | "claims.redeem"
  | "claims.view"
  | "participants.search"
  // admin only
  | "weights.edit"
  | "export.pii"
  | "reports.export"
  | "team.manage"
  | "inventory.adjust"
  | "campaign.manage"
  | "settings.edit"
  | "audit.view"
  | "participants.view_full";

const STAFF_ACTIONS: ReadonlySet<Action> = new Set(["checkin", "claims.redeem", "claims.view", "participants.search"]);

/** Least privilege: staff get only stall operations; admins get everything. */
export function can(ctx: { role: Role }, action: Action): boolean {
  if (ctx.role === "admin") return true;
  return STAFF_ACTIONS.has(action);
}
