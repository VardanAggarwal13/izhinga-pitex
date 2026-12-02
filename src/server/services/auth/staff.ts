import { APIError } from "better-auth/api";
import { AppError } from "@/lib/http";
import { getAdminAuth } from "@/lib/auth/better-auth";
import type { Role } from "@/lib/permissions";

export type StaffContext = {
  staffId: string;
  email: string;
  name: string;
  role: Role;
  /** "all" for admins. */
  campaignIds: string[] | "all";
};

type AdminUserRow = { id: string; email: string; name?: string; role?: string; active?: boolean };

/**
 * Resolve the signed-in admin from the request's better-auth session cookie. A disabled account, or a user
 * without the admin role, is refused even if their session is still valid.
 */
export async function authenticateStaff(headers: Headers, roles: Role[]): Promise<StaffContext> {
  const unauth = () => new AppError("UNAUTHENTICATED", "Please sign in.", 401);
  const auth = await getAdminAuth();
  const session = await auth.api.getSession({ headers });
  if (!session) throw unauth();
  const user = session.user as unknown as AdminUserRow;
  if (user.active === false) throw unauth();
  const role = (user.role ?? "admin") as Role;
  if (!roles.includes(role)) throw new AppError("FORBIDDEN", "You do not have access to this.", 403);
  return { staffId: user.id, email: user.email, name: user.name || user.email, role, campaignIds: "all" };
}

/** Create an admin account. Nobody is signed in by this; the new admin signs in themselves. */
export async function createStaffUser(input: { email: string; password: string; name?: string }): Promise<{ id: string; email: string }> {
  if (input.password.length < 8) throw new AppError("WEAK_PASSWORD", "Password must be at least 8 characters.", 400);
  const auth = await getAdminAuth();
  try {
    const { user } = await auth.api.signUpEmail({
      body: { email: input.email.trim().toLowerCase(), password: input.password, name: input.name?.trim() || input.email.split("@")[0] },
    });
    return { id: user.id, email: user.email };
  } catch (e) {
    if (e instanceof APIError) {
      const code = String((e.body as { code?: string } | undefined)?.code ?? "");
      if (code.includes("USER_ALREADY_EXISTS")) throw new AppError("EMAIL_TAKEN", "An account with that email already exists.", 409);
      throw new AppError("INVALID_INPUT", e.body?.message ?? "Could not create the account.", 400);
    }
    throw e;
  }
}

/** Every admin account, oldest first. */
export async function listAdmins(): Promise<{ id: string; email: string; name: string; active: boolean }[]> {
  const ctx = await (await getAdminAuth()).$context;
  const rows = (await ctx.adapter.findMany({ model: "user", sortBy: { field: "createdAt", direction: "asc" } })) as unknown as AdminUserRow[];
  return rows.map((u) => ({ id: String(u.id), email: u.email, name: u.name ?? "", active: u.active !== false }));
}

/** Turn an account on or off. Turning it off also ends every session it has. */
export async function setAdminActive(id: string, active: boolean): Promise<boolean> {
  const ctx = await (await getAdminAuth()).$context;
  const user = await ctx.internalAdapter.findUserById(id);
  if (!user) return false;
  await ctx.internalAdapter.updateUser(id, { active });
  if (!active) await ctx.internalAdapter.deleteUserSessions(id);
  return true;
}
