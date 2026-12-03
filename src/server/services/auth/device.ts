import { AppError } from "@/lib/http";
import { Participant } from "@/server/models";

/** Name of the long-lived cookie that identifies this browser on this phone (also used to attribute the QR source). */
export const DEVICE_COOKIE = "pitex_anon";
export const DEVICE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/**
 * One entry per phone. A web page can never read a phone's MAC address (browsers do not allow it), so the device is
 * recognised by a random id kept in a long-lived cookie. A new entry from a browser that already holds one is refused,
 * even with a different email or number. It stops casual repeat entries; it cannot stop someone who clears their
 * browser data, uses a private window, or borrows another phone. DEVICE_LIMIT sets how many entries one phone may
 * make (default 1; 0 turns the check off, for example if the stall lends out a shared tablet).
 */
/** How many entries this phone has already made (a single indexed count, so callers can run it alongside other reads). */
export function deviceEntries(campaignId: unknown, deviceId: string | undefined): Promise<number> {
  const limit = Number(process.env.DEVICE_LIMIT ?? 1);
  if (!limit || !deviceId) return Promise.resolve(0);
  return Participant.countDocuments({ campaignId, deviceId });
}

/** Refuse a new entry when this phone has used up its allowance. */
export function assertDeviceUnderLimit(entries: number): void {
  const limit = Number(process.env.DEVICE_LIMIT ?? 1);
  if (limit && entries >= limit) {
    throw new AppError(
      "DEVICE_LIMIT",
      "This phone has already been used to enter the campaign, and each person can take part once. Open the site on the phone you registered with, or ask the iZhinga team for help.",
      409,
    );
  }
}
