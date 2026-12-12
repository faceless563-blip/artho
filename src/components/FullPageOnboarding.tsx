import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, PanInfo, useReducedMotion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Music,
  Volume2,
  VolumeX,
} from "lucide-react";
import { User } from "firebase/auth";
import { ARTHO_LOGO_PRIMARY } from "../constants/assets";
import {
  ONBOARDING_SCENES,
  OnboardingPlaybackState,
  advanceAutoPlay,
  canAutoAdvanceFromScene,
  createInitialOnboardingPlaybackState,
  navigateToSceneManual,
  resolveSwipeNavigation,
  stepSceneManual,
} from "../utils/onboardingState";
import {
  OnboardingAudioEngine,
  OnboardingSfxKind,
} from "../utils/onboardingAudio";
import { OnboardingBackdrop } from "./onboarding/OnboardingBackdrop";
import { Scene01Opening } from "./onboarding/Scene01Opening";
import { Scene02Problem } from "./onboarding/Scene02Problem";
import { Scene03Solution } from "./onboarding/Scene03Solution";
import { Scene04Payoff } from "./onboarding/Scene04Payoff";
import { Scene05SignIn } from "./onboarding/Scene05SignIn";

interface FullPageOnboardingProps {
  onComplete: (
    profileName: string,
    startingBalancePoisha: number,
    startingBalanceProvided?: boolean,
  ) => void;
  onSkip: () => void;
  logoUrl?: string;
  initialProfileName?: string;
  hasExistingSetup?: boolean;
  authUser?: User | null;
  signingIn?: boolean;
  authError?: string | null;
  onSignInWithGoogle?: () => void;
}

const SCENE_BACKGROUNDS: Record<number, string> = {
  0: "#060A09",
  1: "#F4F1EA",
  2: "#F6F4EE",
  3: "#F7F5EF",
  4: "#F8F6F1",
};

export const FullPageOnboarding: React.FC<FullPageOnboardingProps> = ({
  onComplete,
  onSkip,
  logoUrl,
  initialProfileName = "",
  hasExistingSetup = false,
  authUser,
  signingIn = false,
  authError,
  onSignInWithGoogle,
}) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [playback, setPlayback] = useState<OnboardingPlaybackState>(() =>
    createInitialOnboardingPlaybackState(prefersReducedMotion),
  );
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [sfxEnabled, setSfxEnabled] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(
    typeof document !== "undefined" ? document.hidden : false,
  );

  const audioRef = useRef<OnboardingAudioEngine | null>(null);
  if (!audioRef.current) {
    audioRef.current = new OnboardingAudioEngine();
  }

  const currentScene = ONBOARDING_SCENES[playback.sceneIndex];
  const isDarkStage = playback.sceneIndex === 0;

  // Sync tab visibility pause for audio and autoplay
  useEffect(() => {
    const handleVisibility = () => {
      const hidden = document.hidden;
      setIsTabHidden(hidden);
      audioRef.current?.setSuspended(hidden);
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, []);

  // Sync audio scene harmonics & optional VO hook on scene change
  useEffect(() => {
    audioRef.current?.onSceneChange(currentScene.index, currentScene.id);
  }, [currentScene.index, currentScene.id]);

  // Autoplay timer (Scenes 01-04 only; permanently pauses on any manual interaction or reduced motion)
  useEffect(() => {
    if (isTabHidden || !canAutoAdvanceFromScene(playback)) {
      return;
    }
    const duration = currentScene.durationMs;
    if (!duration) return;

    const timer = window.setTimeout(() => {
      setPlayback((prev) => advanceAutoPlay(prev));
    }, duration);

    return () => window.clearTimeout(timer);
  }, [playback, currentScene.durationMs, isTabHidden]);

  const handleAudioCue = useCallback((cue: OnboardingSfxKind) => {
    audioRef.current?.playSfx(cue);
  }, []);

  const handleToggleMusic = () => {
    const next = !musicEnabled;
    setMusicEnabled(next);
    audioRef.current?.setMusicEnabled(next);
  };

  const handleToggleSfx = () => {
    const next = !sfxEnabled;
    setSfxEnabled(next);
    audioRef.current?.setSfxEnabled(next);
    if (next) {
      audioRef.current?.playSfx("navigate");
    }
  };

  const handleManualStep = useCallback((delta: -1 | 1) => {
    audioRef.current?.playSfx("navigate");
    setPlayback((prev) => stepSceneManual(prev, delta));
  }, []);

  const handleManualJump = useCallback((targetIndex: number) => {
    audioRef.current?.playSfx("navigate");
    setPlayback((prev) => navigateToSceneManual(prev, targetIndex));
  }, []);

  const handleSkipAll = useCallback(() => {
    audioRef.current?.dispose();
    onSkip();
  }, [onSkip]);

  const handleCompleteOnboarding = useCallback(
    (
      profileName: string,
      startingBalancePoisha: number,
      startingBalanceProvided = true,
    ) => {
      audioRef.current?.dispose();
      onComplete(profileName, startingBalancePoisha, startingBalanceProvided);
    },
    [onComplete],
  );

  // Keyboard navigation (ignore when typing inside inputs)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        handleManualStep(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        handleManualStep(-1);
      } else if (e.key === "Escape") {
        e.preventDefault();
        handleSkipAll();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleManualStep, handleSkipAll]);

  // Horizontal swipe gesture (never blocks vertical scrolling)
  const handlePanEnd = (_event: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    if (Math.abs(info.offset.y) > Math.abs(info.offset.x) * 1.15) {
      return;
    }
    const dir = resolveSwipeNavigation(info.offset.x, info.velocity.x);
    if (dir !== 0) {
      handleManualStep(dir);
    }
  };

  return (
    <div
      data-testid="onboarding-shell"
      data-scene={currentScene.id}
      data-autoplay={playback.autoPlayActive ? "active" : "paused"}
      className="relative min-h-[100dvh] w-full flex flex-col justify-between overflow-x-clip transition-colors duration-700 ease-out"
      style={{
        backgroundColor: SCENE_BACKGROUNDS[playback.sceneIndex] ?? "#F8F6F1",
        color: isDarkStage ? "#F7F5EE" : "#111815",
      }}
    >
      <OnboardingBackdrop
        sceneIndex={playback.sceneIndex}
        reducedMotion={prefersReducedMotion}
      />
      {/* Top Bar: Minimal Identity + Sound Controls + Skip */}
      <header className="relative z-30 w-full max-w-6xl mx-auto px-4 tablet:px-8 pt-4 pb-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 shrink-0">
          <div
            className={`w-8 h-8 rounded-xl overflow-hidden p-0.5 flex items-center justify-center border ${
              isDarkStage
                ? "bg-white/95 border-white/20"
                : "bg-white border-[#E2DEC9]"
            }`}
          >
            <img
              src={logoUrl || ARTHO_LOGO_PRIMARY}
              alt="Artho"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain rounded-lg"
            />
          </div>
          <span
            className={`font-display text-sm font-bold tracking-tight whitespace-nowrap ${
              isDarkStage ? "text-[#F7F5EE]" : "text-[#111815]"
            }`}
          >
            ARTHO
          </span>
        </div>

        <div className="flex items-center gap-1.5 tablet:gap-2 shrink-0">
          {/* Separate Music Toggle (Muted by default) */}
          <button
            type="button"
            onClick={handleToggleMusic}
            aria-pressed={musicEnabled}
            aria-label={
              musicEnabled
                ? "Mute background music"
                : "Play background music"
            }
            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isDarkStage
                ? musicEnabled
                  ? "bg-emerald-950/90 border-emerald-400/40 text-emerald-100"
                  : "bg-[#111A17]/90 border-white/15 text-[#C7D3CE] hover:text-white"
                : musicEnabled
                  ? "bg-[#EAF5EF]/80 backdrop-blur-md border-[#0B5D46]/35 text-[#0B5D46] shadow-xs"
                  : "bg-white/65 backdrop-blur-md border-white/80 text-[#49534E] hover:text-[#111815] shadow-xs"
            }`}
          >
            <Music className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden tablet:inline">
              {musicEnabled ? "Music On" : "Music Off"}
            </span>
          </button>

          {/* Separate Sound Effects Toggle (Muted by default) */}
          <button
            type="button"
            onClick={handleToggleSfx}
            aria-pressed={sfxEnabled}
            aria-label={
              sfxEnabled ? "Mute sound effects" : "Enable sound effects"
            }
            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isDarkStage
                ? sfxEnabled
                  ? "bg-emerald-950/90 border-emerald-400/40 text-emerald-100"
                  : "bg-[#111A17]/90 border-white/15 text-[#C7D3CE] hover:text-white"
                : sfxEnabled
                  ? "bg-[#EAF5EF]/80 backdrop-blur-md border-[#0B5D46]/35 text-[#0B5D46] shadow-xs"
                  : "bg-white/65 backdrop-blur-md border-white/80 text-[#49534E] hover:text-[#111815] shadow-xs"
            }`}
          >
            {sfxEnabled ? (
              <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden tablet:inline">
              {sfxEnabled ? "SFX On" : "SFX Off"}
            </span>
          </button>

          {playback.sceneIndex < 4 && (
            <button
              type="button"
              onClick={handleSkipAll}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isDarkStage
                  ? "text-[#C7D3CE] hover:text-white hover:bg-white/10"
                  : "text-[#49534E] hover:text-[#111815] hover:bg-white/60"
              }`}
            >
              Skip
            </button>
          )}
        </div>
      </header>

      {/* Main Storyboard Viewport with Horizontal Swipe Support */}
      <motion.main
        aria-live="polite"
        onPanEnd={handlePanEnd}
        style={{ touchAction: "pan-y" }}
        className="relative flex-1 flex items-center justify-center w-full"
      >
        <AnimatePresence mode="wait">
          {playback.sceneIndex === 0 && (
            <motion.section
              key="scene-01"
              aria-label="Scene 1: Cinematic Opening"
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 1.015 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="w-full h-full flex-1 self-stretch flex"
            >
              <Scene01Opening
                reducedMotion={prefersReducedMotion}
                logoUrl={logoUrl}
                onAudioCue={handleAudioCue}
              />
            </motion.section>
          )}

          {playback.sceneIndex === 1 && (
            <motion.section
              key="scene-02"
              aria-label="Scene 2: The Problem"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12, scale: 0.985 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full"
            >
              <Scene02Problem
                reducedMotion={prefersReducedMotion}
                onAudioCue={handleAudioCue}
              />
            </motion.section>
          )}

          {playback.sceneIndex === 2 && (
            <motion.section
              key="scene-03"
              aria-label="Scene 3: The Solution"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12, scale: 0.985 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full"
            >
              <Scene03Solution
                reducedMotion={prefersReducedMotion}
                onAudioCue={handleAudioCue}
              />
            </motion.section>
          )}

          {playback.sceneIndex === 3 && (
            <motion.section
              key="scene-04"
              aria-label="Scene 4: The Payoff"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -12, scale: 0.985 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full"
            >
              <Scene04Payoff
                reducedMotion={prefersReducedMotion}
                onAudioCue={handleAudioCue}
              />
            </motion.section>
          )}

          {playback.sceneIndex === 4 && (
            <motion.section
              key="scene-05"
              aria-label="Scene 5: Sign In"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 w-full"
            >
              <Scene05SignIn
                reducedMotion={prefersReducedMotion}
                logoUrl={logoUrl}
                initialProfileName={initialProfileName}
                hasExistingSetup={hasExistingSetup}
                authUser={authUser}
                signingIn={signingIn}
                authError={authError}
                onSignInWithGoogle={onSignInWithGoogle}
                onComplete={handleCompleteOnboarding}
                onSkip={handleSkipAll}
                onAudioCue={handleAudioCue}
              />
            </motion.section>
          )}
        </AnimatePresence>
      </motion.main>

      {/* Bottom Editorial Progress & Discreet Hybrid Navigation Footer */}
      <footer className="relative z-30 w-full max-w-4xl mx-auto px-4 tablet:px-8 pt-2 pb-[calc(18px+env(safe-area-inset-bottom,0px))]">
        {/* Optional synchronized voiceover caption line when present */}
        {currentScene.voiceoverLine && (
          <p
            className={`text-center text-xs mb-2.5 transition-opacity ${
              isDarkStage ? "text-emerald-100/80" : "text-[#59645E]"
            }`}
          >
            “{currentScene.voiceoverLine}”
          </p>
        )}

        <div className="flex items-center justify-between gap-3">
          {/* Discreet Back Button */}
          <div className="w-24 flex justify-start">
            {playback.sceneIndex > 0 && (
              <button
                type="button"
                onClick={() => handleManualStep(-1)}
                aria-label="Previous scene"
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  isDarkStage
                    ? "text-[#D5DFDA] hover:text-white hover:bg-white/10"
                    : "text-[#49534E] hover:text-[#111815] hover:bg-[#EAE5D7]"
                }`}
              >
                <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Back</span>
              </button>
            )}
          </div>

          {/* 5-Stage Progress Indicator */}
          <nav
            aria-label="Onboarding scenes"
            className="flex items-center gap-2"
          >
            {ONBOARDING_SCENES.map((scene) => {
              const isCurrent = scene.index === playback.sceneIndex;
              const isPassed = scene.index < playback.sceneIndex;
              const isFilling =
                isCurrent &&
                playback.autoPlayActive &&
                !isTabHidden &&
                scene.durationMs !== null;

              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => handleManualJump(scene.index)}
                  aria-label={`Scene ${scene.index + 1} of 5: ${scene.title}`}
                  aria-current={isCurrent ? "step" : undefined}
                  className="min-h-[44px] px-0.5 flex items-center cursor-pointer group focus-visible:outline-none"
                >
                  <span
                    className={`relative block h-1.5 rounded-full overflow-hidden transition-all duration-300 ${
                      isCurrent ? "w-9" : "w-3.5 group-hover:w-5"
                    } ${
                      isDarkStage
                        ? isPassed
                          ? "bg-emerald-400"
                          : "bg-white/25"
                        : isPassed
                          ? "bg-[#0B5D46]"
                          : "bg-[#D5CFC0]"
                    }`}
                  >
                    {isCurrent && (
                      <motion.span
                        key={`${scene.id}-${isFilling ? "auto" : "static"}`}
                        initial={{ scaleX: isFilling ? 0 : 1 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration:
                            isFilling && scene.durationMs
                              ? scene.durationMs / 1000
                              : 0.25,
                          ease: "linear",
                        }}
                        style={{ transformOrigin: "left center" }}
                        className={`block w-full h-full rounded-full ${
                          isDarkStage ? "bg-emerald-400" : "bg-[#0B5D46]"
                        }`}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Discreet Next Button */}
          <div className="w-24 flex justify-end">
            {playback.sceneIndex < 4 ? (
              <button
                type="button"
                onClick={() => handleManualStep(1)}
                aria-label="Next scene"
                className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  isDarkStage
                    ? "bg-[#0B7D5F] text-white hover:bg-[#09694F]"
                    : "bg-[#111815] text-[#FAF8F2] hover:bg-[#1E2A25]"
                }`}
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            ) : (
              <span className="text-[11px] font-medium text-[#6B756F] whitespace-nowrap">
                Scene 5 / 5
              </span>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
