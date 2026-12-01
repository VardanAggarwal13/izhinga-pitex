import { z } from "zod";
import mongoose from "mongoose";
import { AppError } from "@/lib/http";
import type { Role } from "@/lib/permissions";
import { StaffSession, StaffUser } from "@/server/models";
import { createStaffUser } from "./auth/staff";
import { audit, type AuditActor } from "./audit";

const inviteSchema = z.object({
  email: z.string().email().max(200),
  name: z.string().trim().max(80).optional(),
  role: z.enum(["admin", "staff"]),
  password: z.string().min(12).max(200),
  campaignScopes: z.array(z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid campaign")).max(50).optional(),
});

async function otherActiveAdmins(excludeId: string): Promise<number> {
  return StaffUser.countDocuments({ role: "admin", active: true, _id: { $ne: excludeId } });
}

/** Create a team account. The initial password is set by the admin and shared securely; MFA is enrolled at first sign-in. */
export async function inviteStaff(input: z.input<typeof inviteSchema>, actor: AuditActor): Promise<{ id: string }> {
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) throw new AppError("INVALID_INPUT", `${parsed.error.issues[0].path.join(".")}: ${parsed.error.issues[0].message}`, 400);
  if (await StaffUser.exists({ email: parsed.data.email.toLowerCase() })) {
    throw new AppError("EMAIL_TAKEN", "An account with that email already exists.", 409);
  }
  const u = await createStaffUser(parsed.data);
  await audit({
    actor,
    action: "team.invite",
    entity: "staff",
    entityId: u.id,
    diff: { role: parsed.data.role, campaigns: parsed.data.campaignScopes?.length ?? 0 },
  });
  return { id: u.id };
}

export async function disableStaff(id: string, actor: AuditActor): Promise<void> {
  if (id === actor.id) throw new AppError("INVALID_ACTION", "You cannot disable your own account.", 409);
  const u = await StaffUser.findById(id);
  if (!u) throw new AppError("NOT_FOUND", "Account not found.", 404);
  if (u.role === "admin" && u.active && (await otherActiveAdmins(id)) === 0) {
    throw new AppError("LAST_ADMIN", "At least one active admin is required.", 409);
  }
  await StaffUser.updateOne({ _id: id }, { $set: { active: false } });
  await StaffSession.deleteMany({ staffId: id }); // access ends immediately
  await audit({ actor, action: "team.disable", entity: "staff", entityId: id });
}

export async function enableStaff(id: string, actor: AuditActor): Promise<void> {
  const res = await StaffUser.updateOne({ _id: id }, { $set: { active: true, failedLogins: 0 }, $unset: { lockedUntil: "" } });
  if (res.matchedCount === 0) throw new AppError("NOT_FOUND", "Account not found.", 404);
  await audit({ actor, action: "team.enable", entity: "staff", entityId: id });
}

export async function setRole(id: string, role: Role, actor: AuditActor): Promise<void> {
  const u = await StaffUser.findById(id);
  if (!u) throw new AppError("NOT_FOUND", "Account not found.", 404);
  if (u.role === "admin" && role !== "admin" && (id === actor.id || (await otherActiveAdmins(id)) === 0)) {
    throw new AppError("LAST_ADMIN", "You cannot remove the last admin (or your own admin access).", 409);
  }
  await StaffUser.updateOne({ _id: id }, { $set: { role } });
  await StaffSession.deleteMany({ staffId: id }); // re-authenticate with the new role
  await audit({ actor, action: "team.role", entity: "staff", entityId: id, diff: { from: u.role, to: role } });
}

/** Lost phone: clear MFA so the member re-enrols at next sign-in. */
export async function resetMfa(id: string, actor: AuditActor): Promise<void> {
  const res = await StaffUser.updateOne({ _id: id }, { $set: { mfaEnabled: false }, $unset: { mfaSecret: "" } });
  if (res.matchedCount === 0) throw new AppError("NOT_FOUND", "Account not found.", 404);
  await StaffSession.deleteMany({ staffId: id });
  await audit({ actor, action: "team.mfa_reset", entity: "staff", entityId: id });
}
