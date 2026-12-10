import type { StorageLike } from "./storage";

export const SIGNIN_PROMPT_SEEN_KEY = "artho_signin_prompt_seen_v2";

export type EntrySurface = "onboarding" | "signin_nudge" | "none";

export interface EntryGateInput {
  authReady: boolean;
  hasSignedInUser: boolean;
  hasCompletedSetup: boolean;
  hasSeenSignInPrompt: boolean;
  autostartBypass: boolean;
}

/**
 * Resolves which entry experience should display right now:
 * - "onboarding": permanent full-page flow for brand-new users (!hasCompletedSetup)
 * - "signin_nudge": one-time pop-up for returning signed-out users after auth state settles
 * - "none": go straight to the main workspace
 */
export function resolveInitialEntrySurface(input: EntryGateInput): EntrySurface {
  if (input.autostartBypass) {
    return "none";
  }
  if (!input.hasCompletedSetup) {
    return "onboarding";
  }
  if (!input.authReady || input.hasSignedInUser || input.hasSeenSignInPrompt) {
    return "none";
  }
  return "signin_nudge";
}

export function readHasSeenSignInPrompt(storage: StorageLike | null): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(SIGNIN_PROMPT_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function markSignInPromptSeen(storage: StorageLike | null): boolean {
  if (!storage) return true;
  try {
    storage.setItem(SIGNIN_PROMPT_SEEN_KEY, "1");
    return true;
  } catch {
    return false;
  }
}
