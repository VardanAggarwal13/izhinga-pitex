import { sandboxProviders } from "./sandbox";
import type { Integrations } from "./types";

let cached: Integrations | null | undefined;

/**
 * Which integrations are active. INTEGRATIONS_MODE=sandbox enables the in-memory sandbox.
 * Anything else returns null: events stay queued (and visible on the dashboard) instead of failing,
 * until the real iZhinga API client is built and configured.
 */
export function getIntegrations(): Integrations | null {
  if (cached === undefined) cached = process.env.INTEGRATIONS_MODE === "sandbox" ? sandboxProviders() : null;
  return cached;
}
