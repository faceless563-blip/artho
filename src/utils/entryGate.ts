import type { StorageLike } from "./storage";

export const SIGNIN_PROMPT_SEEN_KEY = "artho_signin_prompt_seen_v2";
export const ONBOARDING_INTRO_SEEN_KEY = "artho_onboarding_v3_seen";

export type EntrySurface = "onboarding" | "signin_nudge" | "none";

export interface EntryGateInput {
  authReady: boolean;
  hasSignedInUser: boolean;
  hasCompletedSetup: boolean;
  hasSeenSignInPrompt: boolean;
  hasSeenCinematicOnboarding?: boolean;
  forceOnboarding?: boolean;
  autostartBypass: boolean;
}

export function shouldShowInitialOnboarding(input: {
  hasCompletedSetup: boolean;
  hasSeenCinematicOnboarding?: boolean;
  forceOnboarding?: boolean;
  autostartBypass: boolean;
}): boolean {
  if (input.autostartBypass) {
    return false;
  }
  if (input.forceOnboarding) {
    return true;
  }
  if (!input.hasCompletedSetup) {
    return true;
  }
  return input.hasSeenCinematicOnboarding === false;
}

/**
 * Resolves which entry experience should display right now:
 * - "onboarding": permanent full-page flow for brand-new users (!hasCompletedSetup),
 *   or one-time cinematic intro showcase for existing installed users who haven't seen v3 yet
 * - "signin_nudge": one-time pop-up for returning signed-out users after auth state settles
 * - "none": go straight to the main workspace
 */
export function resolveInitialEntrySurface(input: EntryGateInput): EntrySurface {
  if (shouldShowInitialOnboarding(input)) {
    return "onboarding";
  }
  if (input.autostartBypass) {
    return "none";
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

export function readHasSeenCinematicOnboarding(
  storage: StorageLike | null,
): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(ONBOARDING_INTRO_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

export function markCinematicOnboardingSeen(
  storage: StorageLike | null,
): boolean {
  if (!storage) return true;
  try {
    storage.setItem(ONBOARDING_INTRO_SEEN_KEY, "1");
    return true;
  } catch {
    return false;
  }
}
