import test from "node:test";
import assert from "node:assert/strict";
import {
  DEMO_EXPENSES,
  DEMO_GOALS,
  DEMO_NET_AVAILABLE_POISHA,
  DEMO_SALARY_POISHA,
  DEMO_TOTAL_EXPENSE_POISHA,
  ONBOARDING_SCENES,
  SCENE02_SCATTERED_MINUSES,
  TOTAL_AUTOPLAY_DURATION_MS,
  advanceAutoPlay,
  canAutoAdvanceFromScene,
  createInitialOnboardingPlaybackState,
  getScene02CharacterPhase,
  navigateToSceneManual,
  resolveSwipeNavigation,
  stepSceneManual,
} from "./onboardingState";

test("onboarding storyboard defines 5 scenes totaling 25-35 seconds of autoplay", () => {
  assert.equal(ONBOARDING_SCENES.length, 5);
  assert.ok(
    TOTAL_AUTOPLAY_DURATION_MS >= 25_000 && TOTAL_AUTOPLAY_DURATION_MS <= 35_000,
    `Expected 25-35s total autoplay, got ${TOTAL_AUTOPLAY_DURATION_MS}ms`,
  );
  assert.equal(ONBOARDING_SCENES[4].id, "signin");
  assert.equal(ONBOARDING_SCENES[4].durationMs, null);
});

test("autoplay advances scenes 0 -> 1 -> 2 -> 3 -> 4 and stops permanently on Scene 05", () => {
  let state = createInitialOnboardingPlaybackState(false);
  assert.equal(state.sceneIndex, 0);
  assert.equal(canAutoAdvanceFromScene(state), true);

  state = advanceAutoPlay(state);
  assert.equal(state.sceneIndex, 1);
  state = advanceAutoPlay(state);
  assert.equal(state.sceneIndex, 2);
  state = advanceAutoPlay(state);
  assert.equal(state.sceneIndex, 3);
  state = advanceAutoPlay(state);
  assert.equal(state.sceneIndex, 4);
  assert.equal(state.autoPlayActive, false);
  assert.equal(canAutoAdvanceFromScene(state), false);

  const afterExtraTick = advanceAutoPlay(state);
  assert.equal(afterExtraTick.sceneIndex, 4);
});

test("manual navigation pauses autoplay for the rest of the session", () => {
  const initial = createInitialOnboardingPlaybackState(false);
  const stepped = stepSceneManual(initial, 1);
  assert.equal(stepped.sceneIndex, 1);
  assert.equal(stepped.autoPlayActive, false);
  assert.equal(stepped.userInteracted, true);
  assert.equal(canAutoAdvanceFromScene(stepped), false);

  const jumped = navigateToSceneManual(initial, 3);
  assert.equal(jumped.sceneIndex, 3);
  assert.equal(jumped.autoPlayActive, false);
  assert.equal(advanceAutoPlay(jumped).sceneIndex, 3);
});

test("reduced motion disables initial autoplay cleanly", () => {
  const state = createInitialOnboardingPlaybackState(true);
  assert.equal(state.autoPlayActive, false);
  assert.equal(canAutoAdvanceFromScene(state), false);
});

test("scene stepping clamps strictly between 0 and 4", () => {
  const atStart = createInitialOnboardingPlaybackState(false);
  assert.equal(stepSceneManual(atStart, -1).sceneIndex, 0);

  const atEnd = navigateToSceneManual(atStart, 99);
  assert.equal(atEnd.sceneIndex, 4);
  assert.equal(stepSceneManual(atEnd, 1).sceneIndex, 4);
});

test("swipe gesture threshold detects left/right transitions without triggering on tiny taps", () => {
  assert.equal(resolveSwipeNavigation(-80, 0), 1);
  assert.equal(resolveSwipeNavigation(80, 0), -1);
  assert.equal(resolveSwipeNavigation(-12, -550), 1);
  assert.equal(resolveSwipeNavigation(12, 550), -1);
  assert.equal(resolveSwipeNavigation(-10, -50), 0);
});

test("illustrative storyboard demo amounts are consistent and non-negative", () => {
  assert.equal(DEMO_SALARY_POISHA, 4_800_000);
  assert.equal(DEMO_TOTAL_EXPENSE_POISHA, 2_950_000);
  assert.equal(DEMO_NET_AVAILABLE_POISHA, 1_850_000);
  assert.ok(DEMO_EXPENSES.length >= 4);
  assert.ok(DEMO_GOALS.length >= 2);
});

test("scene 02 scattered minus tokens and character phase progress deterministically", () => {
  assert.ok(SCENE02_SCATTERED_MINUSES.length >= 10);
  for (const token of SCENE02_SCATTERED_MINUSES) {
    assert.ok(token.label.startsWith("-৳"), `Expected -৳ label, got ${token.label}`);
    assert.ok(token.leftPercent >= 0 && token.leftPercent <= 100);
    assert.ok(token.topPercent >= 0 && token.topPercent <= 100);
    assert.ok(token.driftDistancePx > 0);
  }

  assert.equal(getScene02CharacterPhase(0, false), "entering");
  assert.equal(getScene02CharacterPhase(1599, false), "entering");
  assert.equal(getScene02CharacterPhase(1600, false), "inspecting");
  assert.equal(getScene02CharacterPhase(2599, false), "inspecting");
  assert.equal(getScene02CharacterPhase(2600, false), "settled");
  assert.equal(getScene02CharacterPhase(0, true), "settled");
});

