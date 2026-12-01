import bcrypt from "bcryptjs";
import { generateSecret, generateSync, generateURI, verifySync } from "otplib";
import { AppError } from "@/lib/http";
import { decryptText, encryptText } from "@/lib/crypto/phone";
import { hashToken, newToken } from "@/lib/crypto/tokens";
import type { Role } from "@/lib/permissions";
import { StaffSession, StaffUser } from "@/server/models";

export const STAFF_SESSION_MS = 8 * 60 * 60 * 1000;
export const STAFF_COOKIE = "pitex_staff";
const MAX_FAILED = 5;
const LOCK_MS = 15 * 60 * 1000;
const cost = () => Number(process.env.BCRYPT_COST ?? 12);
const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 4);

export type StaffContext = {
  staffId: string;
  email: string;
  name: string;
  role: Role;
  /** "all" for admins; the explicit campaign ids for staff. */
  campaignIds: string[] | "all";
};

export async function createStaffUser(input: {
  email: string;
  password: string;
  role: Role;
  name?: string;
  campaignScopes?: string[];
  active?: boolean;
}): Promise<{ id: string; email: string }> {
  if (input.password.length < 12) throw new AppError("WEAK_PASSWORD", "Password must be at least 12 characters.", 400);
  const u = await StaffUser.create({
    email: input.email.trim().toLowerCase(),
    name: input.name,
    passwordHash: await bcrypt.hash(input.password, cost()),
    role: input.role,
    campaignScopes: input.campaignScopes ?? [],
    active: input.active ?? true,
  });
  return { id: String(u._id), email: u.email };
}

const badCredentials = () => new AppError("INVALID_CREDENTIALS", "Email or password is incorrect.", 401);

export async function loginStaff(
  email: string,
  password: string,
  totp?: string,
  now = new Date(),
): Promise<{ token: string; mfaVerified: boolean; role: Role }> {
  const user = await StaffUser.findOne({ email: String(email).trim().toLowerCase() });
  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH); // keep timing similar for unknown emails
    throw badCredentials();
  }
  if (user.lockedUntil && user.lockedUntil > now) {
    throw new AppError("LOCKED", "Too many failed attempts. Try again in a few minutes.", 429);
  }

  // Atomic increment: parallel guesses cannot all write the same stale count and dodge the lockout.
  const failed = async () => {
    const after = await StaffUser.findOneAndUpdate({ _id: user._id }, { $inc: { failedLogins: 1 } }, { returnDocument: "after" });
    if (after && after.failedLogins >= MAX_FAILED) {
      await StaffUser.updateOne({ _id: user._id }, { $set: { failedLogins: 0, lockedUntil: new Date(now.getTime() + LOCK_MS) } });
    }
  };

  if (!(await bcrypt.compare(password, user.passwordHash))) {
    await failed();
    throw badCredentials();
  }
  if (!user.active) throw new AppError("ACCOUNT_DISABLED", "This account has been disabled.", 403);

  if (user.mfaEnabled) {
    if (!totp) throw new AppError("MFA_REQUIRED", "Enter your authenticator code.", 401);
    const secret = decryptText(user.mfaSecret);
    if (!verifySync({ secret, token: totp, strategy: "totp" }).valid) {
      await failed();
      throw new AppError("INVALID_CODE", "That code is not valid.", 401);
    }
  }

  await StaffUser.updateOne({ _id: user._id }, { $set: { failedLogins: 0 }, $unset: { lockedUntil: "" } });
  const token = newToken();
  await StaffSession.create({
    tokenHash: hashToken(token),
    staffId: user._id,
    mfaVerified: Boolean(user.mfaEnabled),
    expiresAt: new Date(now.getTime() + STAFF_SESSION_MS),
  });
  return { token, mfaVerified: Boolean(user.mfaEnabled), role: user.role };
}

export async function logoutStaff(token: string): Promise<void> {
  if (token) await StaffSession.deleteOne({ tokenHash: hashToken(token) });
}

/** Step 1 of enrolment: create a secret and the otpauth URL to show as a QR code. */
export async function startMfaEnrollment(staffId: string): Promise<{ secret: string; otpauthUrl: string }> {
  const user = await StaffUser.findById(staffId);
  if (!user) throw new AppError("NOT_FOUND", "Account not found.", 404);
  if (user.mfaEnabled) throw new AppError("MFA_ALREADY_ENABLED", "MFA is already enabled. Ask an admin to reset it.", 409);
  const secret = generateSecret();
  await StaffUser.updateOne({ _id: user._id }, { $set: { mfaSecret: encryptText(secret) } });
  return { secret, otpauthUrl: generateURI({ strategy: "totp", issuer: "iZhinga PITEX", label: user.email, secret }) };
}

/** Step 2: prove the authenticator works, then unlock the current session. */
export async function confirmMfaEnrollment(staffId: string, sessionToken: string, code: string): Promise<void> {
  const user = await StaffUser.findById(staffId);
  if (!user?.mfaSecret) throw new AppError("MFA_NOT_STARTED", "Start MFA setup first.", 409);
  if (!verifySync({ secret: decryptText(user.mfaSecret), token: code, strategy: "totp" }).valid) {
    throw new AppError("INVALID_CODE", "That code is not valid.", 401);
  }
  await StaffUser.updateOne({ _id: user._id }, { $set: { mfaEnabled: true } });
  await StaffSession.updateOne({ tokenHash: hashToken(sessionToken), staffId: user._id }, { $set: { mfaVerified: true } });
}

/** Resolve a session token to a staff context, enforcing expiry, MFA and role. */
export async function authenticateStaff(token: string, roles: Role[], now = new Date()): Promise<StaffContext> {
  const unauth = () => new AppError("UNAUTHENTICATED", "Please sign in.", 401);
  if (!token) throw unauth();
  const session = await StaffSession.findOne({ tokenHash: hashToken(token) });
  if (!session || session.expiresAt <= now) throw unauth();
  const user = await StaffUser.findById(session.staffId);
  if (!user || !user.active) throw unauth();
  if (!session.mfaVerified) throw new AppError("MFA_SETUP_REQUIRED", "Complete authenticator setup first.", 403);
  if (!roles.includes(user.role)) throw new AppError("FORBIDDEN", "You do not have access to this.", 403);
  return {
    staffId: String(user._id),
    email: user.email,
    name: user.name ?? user.email,
    role: user.role,
    campaignIds: user.role === "admin" ? "all" : (user.campaignScopes ?? []).map(String),
  };
}

// Exported for tests/tools that need a valid code for a known secret.
export const _totpForTests = (secret: string) => generateSync({ secret, strategy: "totp" });

/** Session lookup without the MFA gate, used only by the MFA enrolment endpoints. */
export async function staffFromSession(
  token: string,
  now = new Date(),
): Promise<{ staffId: string; mfaVerified: boolean } | null> {
  if (!token) return null;
  const s = await StaffSession.findOne({ tokenHash: hashToken(token) });
  if (!s || s.expiresAt <= now) return null;
  return { staffId: String(s.staffId), mfaVerified: Boolean(s.mfaVerified) };
}
