import { AuditLog } from "@/server/models";

export type AuditActor = { id?: string; label?: string };

const SENSITIVE = /phone|password|token|secret|code|email|mfa|hash/i;

/** Remove personal data and secrets from a diff before it is ever stored. */
export function redact(value: unknown, depth = 0): unknown {
  if (value === null || typeof value !== "object" || depth > 6) return value;
  if (Array.isArray(value)) return value.map((v) => redact(v, depth + 1));
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, SENSITIVE.test(k) ? "[redacted]" : redact(v, depth + 1)]),
  );
}

export async function audit(entry: {
  actor?: AuditActor;
  action: string;
  entity?: string;
  entityId?: string;
  diff?: unknown;
  requestId?: string;
}): Promise<void> {
  await AuditLog.create({
    actorId: entry.actor?.id,
    actorLabel: entry.actor?.label ? "[staff]" : undefined,
    action: entry.action,
    entity: entry.entity,
    entityId: entry.entityId,
    diff: entry.diff === undefined ? undefined : redact(entry.diff),
    requestId: entry.requestId,
  });
}

export type AuditItem = { id: string; action: string; entity?: string; entityId?: string; actorId?: string; diff: unknown; createdAt: string };

export async function listAudit(opts: { page: number; pageSize: number; action?: string }): Promise<{ items: AuditItem[]; total: number }> {
  const q = opts.action ? { action: opts.action } : {};
  const [docs, total] = await Promise.all([
    AuditLog.find(q)
      .select("action entity entityId actorId diff createdAt")
      .sort({ createdAt: -1, _id: -1 })
      .skip((opts.page - 1) * opts.pageSize)
      .limit(opts.pageSize)
      .lean<{ _id: unknown; action: string; entity?: string; entityId?: string; actorId?: unknown; diff?: unknown; createdAt: Date }[]>(),
    AuditLog.countDocuments(q),
  ]);
  return {
    total,
    items: docs.map((d) => ({
      id: String(d._id),
      action: d.action,
      entity: d.entity,
      entityId: d.entityId,
      actorId: d.actorId ? String(d.actorId) : undefined,
      diff: d.diff ?? null,
      createdAt: new Date(d.createdAt).toISOString(),
    })),
  };
}
