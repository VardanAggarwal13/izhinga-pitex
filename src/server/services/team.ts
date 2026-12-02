import { z } from "zod";
import { AppError } from "@/lib/http";
import { createStaffUser, listAdmins, setAdminActive } from "./auth/staff";
import { audit, type AuditActor } from "./audit";

const inviteSchema = z.object({
  email: z.string().email().max(200),
  name: z.string().trim().max(80).optional(),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

/** Create a team account. The initial password is set by the admin and shared securely. */
export async function inviteStaff(input: z.input<typeof inviteSchema>, actor: AuditActor): Promise<{ id: string }> {
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) throw new AppError("INVALID_INPUT", `${parsed.error.issues[0].path.join(".")}: ${parsed.error.issues[0].message}`, 400);
  const u = await createStaffUser(parsed.data);
  await audit({ actor, action: "team.invite", entity: "staff", entityId: u.id });
  return { id: u.id };
}

export async function disableStaff(id: string, actor: AuditActor): Promise<void> {
  if (id === actor.id) throw new AppError("INVALID_ACTION", "You cannot disable your own account.", 409);
  const admins = await listAdmins();
  const target = admins.find((a) => a.id === id);
  if (!target) throw new AppError("NOT_FOUND", "Account not found.", 404);
  if (target.active && admins.filter((a) => a.active && a.id !== id).length === 0) {
    throw new AppError("LAST_ADMIN", "At least one active admin is required.", 409);
  }
  await setAdminActive(id, false); // access ends immediately
  await audit({ actor, action: "team.disable", entity: "staff", entityId: id });
}

export async function enableStaff(id: string, actor: AuditActor): Promise<void> {
  if (!(await setAdminActive(id, true))) throw new AppError("NOT_FOUND", "Account not found.", 404);
  await audit({ actor, action: "team.enable", entity: "staff", entityId: id });
}
