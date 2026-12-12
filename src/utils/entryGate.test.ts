import test from "node:test";
import assert from "node:assert/strict";
import {
  ONBOARDING_INTRO_SEEN_KEY,
  SIGNIN_PROMPT_SEEN_KEY,
  markCinematicOnboardingSeen,
  markSignInPromptSeen,
  readHasSeenCinematicOnboarding,
  readHasSeenSignInPrompt,
  resolveInitialEntrySurface,
  shouldShowInitialOnboarding,
} from "./entryGate";
import type { StorageLike } from "./storage";

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

test("new user sees permanent onboarding even before authReady finishes", () => {
  assert.equal(
    resolveInitialEntrySurface({
      authReady: false,
      hasSignedInUser: false,
      hasCompletedSetup: false,
      hasSeenSignInPrompt: false,
      hasSeenCinematicOnboarding: false,
      autostartBypass: false,
    }),
    "onboarding",
  );
  assert.equal(
    resolveInitialEntrySurface({
      authReady: true,
      hasSignedInUser: false,
      hasCompletedSetup: false,
      hasSeenSignInPrompt: true,
      hasSeenCinematicOnboarding: true,
      autostartBypass: false,
    }),
    "onboarding",
  );
});

test("existing installed user who has not seen v3 onboarding gets onboarding once", () => {
  assert.equal(
    shouldShowInitialOnboarding({
      hasCompletedSetup: true,
      hasSeenCinematicOnboarding: false,
      autostartBypass: false,
    }),
    true,
  );
  assert.equal(
    resolveInitialEntrySurface({
      authReady: false,
      hasSignedInUser: true,
      hasCompletedSetup: true,
      hasSeenSignInPrompt: true,
      hasSeenCinematicOnboarding: false,
      autostartBypass: false,
    }),
    "onboarding",
  );
});

test("forceOnboarding launches onboarding even when previously completed and seen", () => {
  assert.equal(
    shouldShowInitialOnboarding({
      hasCompletedSetup: true,
      hasSeenCinematicOnboarding: true,
      forceOnboarding: true,
      autostartBypass: false,
    }),
    true,
  );
});

test("existing signed-out user sees one-time signin_nudge only after authReady settles", () => {
  assert.equal(
    resolveInitialEntrySurface({
      authReady: false,
      hasSignedInUser: false,
      hasCompletedSetup: true,
      hasSeenSignInPrompt: false,
      hasSeenCinematicOnboarding: true,
      autostartBypass: false,
    }),
    "none",
  );
  assert.equal(
    resolveInitialEntrySurface({
      authReady: true,
      hasSignedInUser: false,
      hasCompletedSetup: true,
      hasSeenSignInPrompt: false,
      hasSeenCinematicOnboarding: true,
      autostartBypass: false,
    }),
    "signin_nudge",
  );
});

test("existing signed-in user never sees one-time signin_nudge", () => {
  assert.equal(
    resolveInitialEntrySurface({
      authReady: true,
      hasSignedInUser: true,
      hasCompletedSetup: true,
      hasSeenSignInPrompt: false,
      hasSeenCinematicOnboarding: true,
      autostartBypass: false,
    }),
    "none",
  );
});

test("existing signed-out user who already saw/dismissed prompt never sees it again", () => {
  assert.equal(
    resolveInitialEntrySurface({
      authReady: true,
      hasSignedInUser: false,
      hasCompletedSetup: true,
      hasSeenSignInPrompt: true,
      hasSeenCinematicOnboarding: true,
      autostartBypass: false,
    }),
    "none",
  );
});

test("autostartBypass skips both onboarding and signin_nudge", () => {
  assert.equal(
    resolveInitialEntrySurface({
      authReady: true,
      hasSignedInUser: false,
      hasCompletedSetup: false,
      hasSeenSignInPrompt: false,
      hasSeenCinematicOnboarding: false,
      autostartBypass: true,
    }),
    "none",
  );
  assert.equal(
    resolveInitialEntrySurface({
      authReady: true,
      hasSignedInUser: false,
      hasCompletedSetup: true,
      hasSeenSignInPrompt: false,
      hasSeenCinematicOnboarding: false,
      autostartBypass: true,
    }),
    "none",
  );
});

test("storage helpers safely read and mark one-time prompt and onboarding flags", () => {
  const store = new MemoryStorage();
  assert.equal(SIGNIN_PROMPT_SEEN_KEY, "artho_signin_prompt_seen_v2");
  assert.equal(readHasSeenSignInPrompt(store), false);
  assert.equal(markSignInPromptSeen(store), true);
  assert.equal(store.getItem(SIGNIN_PROMPT_SEEN_KEY), "1");
  assert.equal(readHasSeenSignInPrompt(store), true);
  assert.equal(readHasSeenSignInPrompt(null), false);

  assert.equal(ONBOARDING_INTRO_SEEN_KEY, "artho_onboarding_v3_seen");
  assert.equal(readHasSeenCinematicOnboarding(store), false);
  assert.equal(markCinematicOnboardingSeen(store), true);
  assert.equal(store.getItem(ONBOARDING_INTRO_SEEN_KEY), "1");
  assert.equal(readHasSeenCinematicOnboarding(store), true);
  assert.equal(readHasSeenCinematicOnboarding(null), false);
});
