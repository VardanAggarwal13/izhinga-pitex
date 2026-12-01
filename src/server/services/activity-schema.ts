import { z } from "zod";

export const ACTIVITY_KEYS = ["instagram", "facebook", "app", "rating"] as const;
export type ActivityKey = (typeof ACTIVITY_KEYS)[number];

/** Public clients may only report a click or a self-report. "verified" is never accepted here. */
export const activityRequestSchema = z.object({ status: z.enum(["clicked", "self_reported"]) }).strict();
