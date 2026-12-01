import { z } from "zod";
import mongoose from "mongoose";
import { AppError } from "@/lib/http";
import { Campaign, Inventory } from "@/server/models";
import { audit, type AuditActor } from "./audit";

const schema = z.object({
  campaignId: z.string().refine((v) => mongoose.isValidObjectId(v), "Invalid campaign"),
  sku: z.string().trim().min(1).max(40),
  outcome: z.enum(["GIFT", "LUCKY"]),
  label: z.string().trim().max(120).optional(),
  delta: z.number().int().refine((n) => n !== 0, "Change cannot be 0"),
  reason: z.string().trim().min(3, "A reason is required").max(300),
});

/** Audited stock adjustment. Never lets `available` go below zero. */
export async function adjustInventory(input: z.input<typeof schema> & { actor: AuditActor }): Promise<{ available: number }> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new AppError("INVALID_INPUT", `${parsed.error.issues[0].path.join(".")}: ${parsed.error.issues[0].message}`, 400);
  const { campaignId, sku, outcome, label, delta, reason } = parsed.data;
  if (!(await Campaign.exists({ _id: campaignId }))) throw new AppError("NOT_FOUND", "Campaign not found.", 404);

  const existing = await Inventory.findOne({ campaignId, sku });
  if (!existing) {
    if (delta < 0) throw new AppError("INSUFFICIENT_STOCK", "That SKU has no stock to remove.", 409);
    await Inventory.create({ campaignId, sku, outcome, label, available: delta });
  } else {
    const updated = await Inventory.findOneAndUpdate(
      { _id: existing._id, available: { $gte: -delta } },
      { $inc: { available: delta }, ...(label ? { $set: { label } } : {}) },
      { returnDocument: "after" },
    );
    if (!updated) throw new AppError("INSUFFICIENT_STOCK", "That would take available stock below zero.", 409);
  }
  const after = (await Inventory.findOne({ campaignId, sku }))!.available as number;
  await audit({
    actor: input.actor,
    action: "inventory.adjust",
    entity: "inventory",
    entityId: sku,
    diff: { campaignId, sku, delta, reason, before: after - delta, after },
  });
  return { available: after };
}
