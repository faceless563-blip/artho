import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  SCENE02_SCATTERED_MINUSES,
  Scene02CharacterPhase,
  getScene02CharacterPhase,
} from "../../utils/onboardingState";
import { Scene02FrustratedCharacter } from "./Scene02FrustratedCharacter";

interface Scene02ProblemProps {
  reducedMotion: boolean;
  onAudioCue?: (cue: "income" | "expense") => void;
}

export const Scene02Problem: React.FC<Scene02ProblemProps> = ({
  reducedMotion,
  onAudioCue,
}) => {
  const [phase, setPhase] = useState<Scene02CharacterPhase>(() =>
    getScene02CharacterPhase(0, reducedMotion),
  );

  useEffect(() => {
    if (reducedMotion) {
      setPhase("settled");
      return;
    }

    setPhase("entering");

    const timers: number[] = [
      window.setTimeout(() => {
        onAudioCue?.("expense");
      }, 850),
      window.setTimeout(() => {
        setPhase("inspecting");
        onAudioCue?.("expense");
      }, 1600),
      window.setTimeout(() => {
        setPhase("settled");
        onAudioCue?.("expense");
      }, 2600),
    ];

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [reducedMotion, onAudioCue]);

  return (
    <div
      data-testid="onboarding-scene-problem"
      className="relative w-full min-h-[calc(100dvh-165px)] flex flex-col items-center justify-center overflow-hidden px-4 tablet:px-8 py-3 tablet:py-5"
    >
      {/* Scattered Drifting Minus Numbers in Scene 02 Background */}
      <div
        data-testid="scene02-minus-scatter"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      >
        {SCENE02_SCATTERED_MINUSES.map((token) => (
          <motion.span
            key={token.id}
            className="absolute -translate-x-1/2 font-mono-tabular font-semibold tracking-tight text-[#A62636] text-sm tablet:text-lg desktop:text-xl whitespace-nowrap"
            style={{
              left: `${token.leftPercent}%`,
              top: `${token.topPercent}%`,
              rotate: token.rotateDeg,
              scale: token.scale,
            }}
            initial={
              reducedMotion
                ? { opacity: token.peakOpacity * 0.85, y: 0 }
                : { opacity: 0, y: -24 }
            }
            animate={
              reducedMotion
                ? { opacity: token.peakOpacity * 0.85, y: 0 }
                : {
                    opacity: [0, token.peakOpacity, token.peakOpacity, 0],
                    y: [-24, token.driftDistancePx],
                  }
            }
            transition={
              reducedMotion
                ? { duration: 0 }
                : {
                    duration: token.durationSec,
                    delay: token.delaySec,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }
            }
          >
            {token.label}
          </motion.span>
        ))}

        {/* Soft central ivory radial veil keeping editorial headline contrast high */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 50% 34% at 50% 21%, rgba(244, 241, 234, 0.9) 0%, rgba(244, 241, 234, 0.45) 55%, transparent 100%)",
          }}
        />
      </div>

      {/* Stacked Vertical Composition: Editorial Copy Above, Animated Character Below */}
      <div className="relative z-10 w-full max-w-2xl mx-auto flex flex-col items-center text-center gap-4 tablet:gap-6">
        {/* Preserved Editorial Story Copy with Soft Legibility Halo */}
        <div
          className="space-y-3 tablet:space-y-3.5 max-w-xl mx-auto px-4 py-2 rounded-3xl"
          style={{
            background:
              "radial-gradient(ellipse 92% 85% at 50% 50%, rgba(244, 241, 234, 0.92) 55%, rgba(244, 241, 234, 0) 100%)",
          }}
        >
          <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#0B5D46]">
            02 · The Problem
          </p>
          <h1 className="font-display text-3xl tablet:text-5xl font-bold tracking-tight text-[#111815] leading-[1.08] [text-wrap:balance]">
            Where did it all go?
          </h1>
          <p className="text-sm tablet:text-base text-[#49534E] leading-relaxed max-w-lg mx-auto">
            Month-start salary feels generous until everyday rent, groceries,
            commutes, and quiet micro-spends scatter across the calendar.
          </p>
          <p className="text-xs text-[#6B756F]">
            Illustrative example <span aria-hidden="true">·</span> Not added to
            your ledger
          </p>
        </div>

        {/* Frustrated Character Inspecting Open Empty Wallet */}
        <div className="w-full pt-1 tablet:pt-2">
          <Scene02FrustratedCharacter
            phase={phase}
            reducedMotion={reducedMotion}
          />
        </div>
      </div>
    </div>
  );
};
