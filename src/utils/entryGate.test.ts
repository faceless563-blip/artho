import test from "node:test";
import assert from "node:assert/strict";
import {
  SIGNIN_PROMPT_SEEN_KEY,
  markSignInPromptSeen,
  readHasSeenSignInPrompt,
  resolveInitialEntrySurface,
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
      autostartBypass: false,
    }),
    "onboarding",
  );
});

test("existing signed-out user sees one-time signin_nudge only after authReady settles", () => {
  assert.equal(
    resolveInitialEntrySurface({
      authReady: false,
      hasSignedInUser: false,
      hasCompletedSetup: true,
      hasSeenSignInPrompt: false,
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
      autostartBypass: true,
    }),
    "none",
  );
});

test("storage helpers safely read and mark one-time prompt flag", () => {
  const store = new MemoryStorage();
  assert.equal(SIGNIN_PROMPT_SEEN_KEY, "artho_signin_prompt_seen_v2");
  assert.equal(readHasSeenSignInPrompt(store), false);
  assert.equal(markSignInPromptSeen(store), true);
  assert.equal(store.getItem(SIGNIN_PROMPT_SEEN_KEY), "1");
  assert.equal(readHasSeenSignInPrompt(store), true);
  assert.equal(readHasSeenSignInPrompt(null), false);
});
