import { nextStepPath } from "@/lib/client/steps";
import type { ParticipantState } from "@/server/services/participant";

/**
 * A small note kept in this browser (not the session itself) about where a returning visitor should land, so the site
 * can send them straight to their reward without first showing the registration form and waiting for the server to say
 * they are signed in. It is only a shortcut: the pages still ask the server, and a "not signed in" answer clears it.
 */
const KEY = "pitex-resume";
/** A little shorter than the 12 hour sign-in, so the note never outlives the session. */
const MAX_AGE_MS = 11 * 60 * 60 * 1000;

export function rememberStep(state: Pick<ParticipantState, "participant" | "spins" | "campaign">): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ path: nextStepPath(state.campaign.slug, state), at: Date.now() }));
  } catch {
    /* storage unavailable: the shortcut is simply not used */
  }
}

export function forgetStep(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** The page this browser should open instead of the registration form, or null for a first-time visitor. */
export function resumePath(): string | null {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? "null") as { path?: string; at?: number } | null;
    return r?.path && r.at && Date.now() - r.at < MAX_AGE_MS ? r.path : null;
  } catch {
    return null;
  }
}

/**
 * Runs in the page's HTML before it is painted (an inline script), so a returning visitor who opens the registration
 * address directly is moved on before the form can flash. Keep it in step with the functions above.
 */
export const RESUME_REDIRECT_SCRIPT = `try{var r=JSON.parse(localStorage.getItem("${KEY}")||"null");if(r&&r.path&&r.at&&Date.now()-r.at<${MAX_AGE_MS}&&r.path!==location.pathname){location.replace(r.path)}}catch(e){}`;
