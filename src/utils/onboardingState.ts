export type OnboardingSceneIndex = 0 | 1 | 2 | 3 | 4;

export type OnboardingSceneId =
  | "opening"
  | "problem"
  | "solution"
  | "payoff"
  | "signin";

export type OnboardingAtmosphere = "dark" | "dusk" | "warm";

export interface OnboardingSceneSpec {
  index: OnboardingSceneIndex;
  id: OnboardingSceneId;
  code: string;
  title: string;
  headline: string;
  subline: string;
  voiceoverLine: string | null;
  durationMs: number | null; // null on final Sign In scene (never auto-advances)
  atmosphere: OnboardingAtmosphere;
}

export const ONBOARDING_SCENES: readonly OnboardingSceneSpec[] = [
  {
    index: 0,
    id: "opening",
    code: "01",
    title: "Cinematic Opening",
    headline: "ARTHO",
    subline: "Clarity for every taka.",
    voiceoverLine: null,
    durationMs: 6000,
    atmosphere: "dark",
  },
  {
    index: 1,
    id: "problem",
    code: "02",
    title: "The Problem",
    headline: "Where did it all go?",
    subline: "Small everyday spends quietly blur the whole month.",
    voiceoverLine: "Ever wonder where it all goes?",
    durationMs: 7000,
    atmosphere: "dusk",
  },
  {
    index: 2,
    id: "solution",
    code: "03",
    title: "The Solution",
    headline: "Know where your money goes.",
    subline: "Every entry settles into a calm, readable ledger.",
    voiceoverLine: "See the whole picture.",
    durationMs: 7000,
    atmosphere: "warm",
  },
  {
    index: 3,
    id: "payoff",
    code: "04",
    title: "The Payoff",
    headline: "Give every goal a direction.",
    subline: "Reserve funds for what matters without losing track of daily cash.",
    voiceoverLine: "Every taka, intentional.",
    durationMs: 7000,
    atmosphere: "warm",
  },
  {
    index: 4,
    id: "signin",
    code: "05",
    title: "Sign In",
    headline: "Your money. Your direction.",
    subline: "Back up your accounts, transactions, and savings goals privately.",
    voiceoverLine: "Private by design. Ready whenever you are.",
    durationMs: null,
    atmosphere: "warm",
  },
] as const;

export const TOTAL_AUTOPLAY_DURATION_MS = ONBOARDING_SCENES.reduce(
  (sum, s) => sum + (s.durationMs ?? 0),
  0,
);

export interface OnboardingPlaybackState {
  sceneIndex: OnboardingSceneIndex;
  autoPlayActive: boolean;
  userInteracted: boolean;
}

export function createInitialOnboardingPlaybackState(
  reducedMotion = false,
): OnboardingPlaybackState {
  return {
    sceneIndex: 0,
    autoPlayActive: !reducedMotion,
    userInteracted: false,
  };
}

export function canAutoAdvanceFromScene(
  state: OnboardingPlaybackState,
): boolean {
  if (!state.autoPlayActive || state.userInteracted) return false;
  const scene = ONBOARDING_SCENES[state.sceneIndex];
  if (!scene || scene.durationMs === null) return false;
  return state.sceneIndex < 4;
}

export function advanceAutoPlay(
  state: OnboardingPlaybackState,
): OnboardingPlaybackState {
  if (!canAutoAdvanceFromScene(state)) {
    return state.sceneIndex === 4
      ? { ...state, autoPlayActive: false }
      : state;
  }
  const nextIndex = Math.min(4, state.sceneIndex + 1) as OnboardingSceneIndex;
  return {
    sceneIndex: nextIndex,
    autoPlayActive: nextIndex < 4 ? state.autoPlayActive : false,
    userInteracted: state.userInteracted,
  };
}

export function navigateToSceneManual(
  _state: OnboardingPlaybackState,
  targetIndex: number,
): OnboardingPlaybackState {
  const clamped = Math.max(0, Math.min(4, Math.trunc(targetIndex))) as OnboardingSceneIndex;
  return {
    sceneIndex: clamped,
    autoPlayActive: false,
    userInteracted: true,
  };
}

export function stepSceneManual(
  state: OnboardingPlaybackState,
  delta: -1 | 1,
): OnboardingPlaybackState {
  const next = Math.max(
    0,
    Math.min(4, state.sceneIndex + delta),
  ) as OnboardingSceneIndex;
  return {
    sceneIndex: next,
    autoPlayActive: false,
    userInteracted: true,
  };
}

export function resolveSwipeNavigation(
  offsetX: number,
  velocityX: number,
  thresholdPx = 48,
): -1 | 1 | 0 {
  if (offsetX <= -thresholdPx || velocityX <= -420) {
    return 1;
  }
  if (offsetX >= thresholdPx || velocityX >= 420) {
    return -1;
  }
  return 0;
}

/**
 * Isolated illustrative demonstration data for Scenes 02–04.
 * Never persisted or mixed into the user's real financial ledger.
 */
export interface DemoTransactionItem {
  id: string;
  description: string;
  category: string;
  dateLabel: string;
  type: "INCOME" | "EXPENSE";
  amountPoisha: number;
  appearAtMs: number;
}

export const DEMO_SALARY_POISHA = 4_800_000; // ৳48,000

export const DEMO_EXPENSES: readonly DemoTransactionItem[] = [
  {
    id: "demo_rent",
    description: "Apartment & Utilities",
    category: "Housing & Rent",
    dateLabel: "02 Dec",
    type: "EXPENSE",
    amountPoisha: 1_850_000, // ৳18,500
    appearAtMs: 1150,
  },
  {
    id: "demo_groceries",
    description: "Fresh Market Groceries",
    category: "Groceries",
    dateLabel: "05 Dec",
    type: "EXPENSE",
    amountPoisha: 485_000, // ৳4,850
    appearAtMs: 2150,
  },
  {
    id: "demo_transport",
    description: "Daily Commute & Rides",
    category: "Transport",
    dateLabel: "08 Dec",
    type: "EXPENSE",
    amountPoisha: 240_000, // ৳2,400
    appearAtMs: 3100,
  },
  {
    id: "demo_dining",
    description: "Coffee & Quick Lunches",
    category: "Food & Dining",
    dateLabel: "10 Dec",
    type: "EXPENSE",
    amountPoisha: 165_000, // ৳1,650
    appearAtMs: 4000,
  },
  {
    id: "demo_bills",
    description: "Fiber Internet & Mobile",
    category: "Bills & Utilities",
    dateLabel: "12 Dec",
    type: "EXPENSE",
    amountPoisha: 210_000, // ৳2,100
    appearAtMs: 4850,
  },
] as const;

export const DEMO_TOTAL_EXPENSE_POISHA = DEMO_EXPENSES.reduce(
  (sum, item) => sum + item.amountPoisha,
  0,
); // ৳29,500

export const DEMO_NET_AVAILABLE_POISHA =
  DEMO_SALARY_POISHA - DEMO_TOTAL_EXPENSE_POISHA; // ৳18,500

export interface DemoGoalAllocationItem {
  id: string;
  name: string;
  category: string;
  targetPoisha: number;
  initialAllocatedPoisha: number;
  addedAllocationPoisha: number;
  accentColor: string;
}

export const DEMO_GOALS: readonly DemoGoalAllocationItem[] = [
  {
    id: "demo_goal_cushion",
    name: "Emergency Cushion",
    category: "Emergency Fund",
    targetPoisha: 2_000_000, // ৳20,000
    initialAllocatedPoisha: 450_000, // ৳4,500
    addedAllocationPoisha: 750_000, // +৳7,500 -> ৳12,000 (60%)
    accentColor: "#0B7D5F",
  },
  {
    id: "demo_goal_laptop",
    name: "Workstation Upgrade",
    category: "Electronics",
    targetPoisha: 1_500_000, // ৳15,000
    initialAllocatedPoisha: 300_000, // ৳3,000
    addedAllocationPoisha: 450_000, // +৳4,500 -> ৳7,500 (50%)
    accentColor: "#4338CA",
  },
] as const;

export type Scene02CharacterPhase = "entering" | "inspecting" | "settled";

export interface ScatteredMinusToken {
  id: string;
  label: string;
  leftPercent: number;
  topPercent: number;
  driftDistancePx: number;
  delaySec: number;
  durationSec: number;
  peakOpacity: number;
  scale: number;
  rotateDeg: number;
}

export const SCENE02_SCATTERED_MINUSES: readonly ScatteredMinusToken[] = [
  {
    id: "minus_1",
    label: "-৳450",
    leftPercent: 9,
    topPercent: 46,
    driftDistancePx: 120,
    delaySec: 0,
    durationSec: 5.0,
    peakOpacity: 0.72,
    scale: 1.08,
    rotateDeg: -5,
  },
  {
    id: "minus_2",
    label: "-৳1,200",
    leftPercent: 87,
    topPercent: 48,
    driftDistancePx: 125,
    delaySec: 0.4,
    durationSec: 5.5,
    peakOpacity: 0.76,
    scale: 1.16,
    rotateDeg: 4,
  },
  {
    id: "minus_3",
    label: "-৳180",
    leftPercent: 15,
    topPercent: 40,
    driftDistancePx: 135,
    delaySec: 0.85,
    durationSec: 4.8,
    peakOpacity: 0.64,
    scale: 0.96,
    rotateDeg: 3,
  },
  {
    id: "minus_4",
    label: "-৳850",
    leftPercent: 82,
    topPercent: 42,
    driftDistancePx: 150,
    delaySec: 1.2,
    durationSec: 5.2,
    peakOpacity: 0.74,
    scale: 1.1,
    rotateDeg: -4,
  },
  {
    id: "minus_5",
    label: "-৳320",
    leftPercent: 9,
    topPercent: 62,
    driftDistancePx: 135,
    delaySec: 0.25,
    durationSec: 4.9,
    peakOpacity: 0.78,
    scale: 1.04,
    rotateDeg: -6,
  },
  {
    id: "minus_6",
    label: "-৳600",
    leftPercent: 89,
    topPercent: 64,
    driftDistancePx: 145,
    delaySec: 0.7,
    durationSec: 5.4,
    peakOpacity: 0.75,
    scale: 1.12,
    rotateDeg: 5,
  },
  {
    id: "minus_7",
    label: "-৳95",
    leftPercent: 24,
    topPercent: 74,
    driftDistancePx: 115,
    delaySec: 1.4,
    durationSec: 4.6,
    peakOpacity: 0.66,
    scale: 0.95,
    rotateDeg: -3,
  },
  {
    id: "minus_8",
    label: "-৳1,450",
    leftPercent: 74,
    topPercent: 73,
    driftDistancePx: 130,
    delaySec: 0.15,
    durationSec: 5.8,
    peakOpacity: 0.72,
    scale: 1.14,
    rotateDeg: 3,
  },
  {
    id: "minus_9",
    label: "-৳240",
    leftPercent: 24,
    topPercent: 4,
    driftDistancePx: 110,
    delaySec: 1.7,
    durationSec: 4.9,
    peakOpacity: 0.56,
    scale: 0.94,
    rotateDeg: 4,
  },
  {
    id: "minus_10",
    label: "-৳520",
    leftPercent: 75,
    topPercent: 5,
    driftDistancePx: 115,
    delaySec: 1.05,
    durationSec: 5.2,
    peakOpacity: 0.58,
    scale: 1.0,
    rotateDeg: -3,
  },
  {
    id: "minus_11",
    label: "-৳150",
    leftPercent: 22,
    topPercent: 52,
    driftDistancePx: 130,
    delaySec: 2.0,
    durationSec: 4.7,
    peakOpacity: 0.62,
    scale: 0.98,
    rotateDeg: 4,
  },
  {
    id: "minus_12",
    label: "-৳780",
    leftPercent: 77,
    topPercent: 55,
    driftDistancePx: 140,
    delaySec: 1.55,
    durationSec: 5.4,
    peakOpacity: 0.68,
    scale: 1.06,
    rotateDeg: -2,
  },
] as const;

export function getScene02CharacterPhase(
  elapsedMs: number,
  reducedMotion: boolean,
): Scene02CharacterPhase {
  if (reducedMotion || elapsedMs >= 2600) {
    return "settled";
  }
  if (elapsedMs >= 1600) {
    return "inspecting";
  }
  return "entering";
}

