/** Everyone who signs in to the dashboard is an admin: there is no separate staff role any more. */
export type Role = "admin";

export type Action =
  // stall desk
  | "checkin"
  | "claims.redeem"
  | "claims.view"
  | "participants.search"
  // management
  | "weights.edit"
  | "export.pii"
  | "reports.export"
  | "team.manage"
  | "inventory.adjust"
  | "campaign.manage"
  | "settings.edit"
  | "audit.view"
  | "participants.view_full";

/** Every admin may do everything. */
export function can(_ctx: { role: Role }, action: Action): boolean {
  void action;
  return true;
}
