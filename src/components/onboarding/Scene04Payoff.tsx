import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Target } from "lucide-react";
import {
  DEMO_GOALS,
  DEMO_NET_AVAILABLE_POISHA,
} from "../../utils/onboardingState";
import { formatPoisha } from "../../utils/money";
import { AnimatedNumber } from "../AnimatedNumber";

interface Scene04PayoffProps {
  reducedMotion: boolean;
  onAudioCue?: (cue: "allocate") => void;
}

export const Scene04Payoff: React.FC<Scene04PayoffProps> = ({
  reducedMotion,
  onAudioCue,
}) => {
  const [allocatedStep, setAllocatedStep] = useState<0 | 1 | 2>(
    reducedMotion ? 2 : 0,
  );

  useEffect(() => {
    if (reducedMotion) {
      setAllocatedStep(2);
      return;
    }

    setAllocatedStep(0);
    const t1 = window.setTimeout(() => {
      setAllocatedStep(1);
      onAudioCue?.("allocate");
    }, 1100);
    const t2 = window.setTimeout(() => {
      setAllocatedStep(2);
      onAudioCue?.("allocate");
    }, 2600);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [reducedMotion, onAudioCue]);

  const addedTotal =
    (allocatedStep >= 1 ? DEMO_GOALS[0].addedAllocationPoisha : 0) +
    (allocatedStep >= 2 ? DEMO_GOALS[1].addedAllocationPoisha : 0);

  const availableAfterAlloc = DEMO_NET_AVAILABLE_POISHA - addedTotal;
  const totalReserved =
    DEMO_GOALS.reduce((s, g) => s + g.initialAllocatedPoisha, 0) + addedTotal;

  return (
    <div
      data-testid="onboarding-scene-payoff"
      className="w-full max-w-5xl mx-auto px-4 tablet:px-8 py-4 tablet:py-6 grid grid-cols-1 desktop:grid-cols-12 gap-6 desktop:gap-10 items-center"
    >
      {/* Editorial Story Copy */}
      <div className="desktop:col-span-5 space-y-4 text-center desktop:text-left">
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#0B5D46]">
          04 · The Payoff
        </p>
        <h1 className="font-display text-3xl tablet:text-5xl font-bold tracking-tight text-[#111815] leading-[1.08] [text-wrap:balance]">
          Give every goal a direction.
        </h1>
        <p className="text-sm tablet:text-base text-[#49534E] leading-relaxed max-w-md mx-auto desktop:mx-0">
          Set aside savings from your available money into dedicated goal jars—so
          future plans grow without blurring what is safe to spend today.
        </p>

        {!reducedMotion && (
          <button
            type="button"
            onClick={() => {
              setAllocatedStep(0);
              window.setTimeout(() => {
                setAllocatedStep(1);
                onAudioCue?.("allocate");
              }, 350);
              window.setTimeout(() => {
                setAllocatedStep(2);
                onAudioCue?.("allocate");
              }, 1150);
            }}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl text-xs font-semibold text-[#0B5D46] bg-white/68 hover:bg-white/90 backdrop-blur-md border border-white/85 shadow-xs transition-all cursor-pointer"
          >
            <Target className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Replay goal allocation</span>
          </button>
        )}
      </div>

      {/* Authentic Frosted Glass ARTHO Goals Allocation Choreography */}
      <div className="desktop:col-span-7 space-y-3.5">
        {/* Top Balance Split: Available vs Reserved */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl p-4 bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/80 shadow-[0_16px_40px_-14px_rgba(17,24,21,0.12),inset_0_1px_0_rgba(255,255,255,0.92)]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#4D5751]">
              Available Money
            </p>
            <AnimatedNumber
              valuePoisha={availableAfterAlloc}
              stepPoisha={100}
              data-testid="scene04-available-money"
              className="mt-1.5 block font-mono-tabular text-xl tablet:text-2xl font-bold text-[#0B7D5F]"
            />
            <p className="mt-1 text-[11px] text-[#5A6078]">
              Free to spend daily
            </p>
          </div>

          <div
            className="rounded-2xl p-4 backdrop-blur-xl backdrop-saturate-150 border border-indigo-200/70 shadow-[0_16px_40px_-14px_rgba(67,56,202,0.14),inset_0_1px_0_rgba(255,255,255,0.92)]"
            style={{
              background:
                "linear-gradient(135deg, rgba(255, 255, 255, 0.72) 0%, rgba(238, 240, 255, 0.68) 100%)",
            }}
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#4D5751]">
              Reserved for Goals
            </p>
            <AnimatedNumber
              valuePoisha={totalReserved}
              stepPoisha={100}
              data-testid="scene04-reserved-money"
              className="mt-1.5 block font-mono-tabular text-xl tablet:text-2xl font-bold text-[#3730A3]"
            />
            <p className="mt-1 text-[11px] text-[#5A6078]">
              Protected inside jars
            </p>
          </div>
        </div>

        {/* Multiple Savings Goal Cards with Rising Ambient Fill */}
        <div className="grid grid-cols-1 tablet:grid-cols-2 gap-3">
          {DEMO_GOALS.map((goal, idx) => {
            const isAllocated = allocatedStep >= idx + 1;
            const currentAllocated =
              goal.initialAllocatedPoisha +
              (isAllocated ? goal.addedAllocationPoisha : 0);
            const pct = Math.min(
              100,
              Math.round((currentAllocated / goal.targetPoisha) * 100),
            );

            return (
              <motion.article
                key={goal.id}
                initial={reducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: idx * 0.12,
                  duration: 0.45,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="relative overflow-hidden rounded-2xl bg-white/64 backdrop-blur-xl backdrop-saturate-150 border border-white/85 p-4 shadow-[0_18px_42px_-14px_rgba(17,24,21,0.12),inset_0_1px_0_rgba(255,255,255,0.94)] space-y-3"
              >
                {/* Subtle rising ambient goal liquid tint inside frosted jar */}
                <motion.div
                  aria-hidden="true"
                  initial={false}
                  animate={{ height: `${pct}%` }}
                  transition={{ type: "spring", stiffness: 120, damping: 24 }}
                  className="pointer-events-none absolute inset-x-0 bottom-0 opacity-[0.1]"
                  style={{
                    background: `linear-gradient(0deg, ${goal.accentColor} 0%, transparent 100%)`,
                  }}
                />

                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-[#5A6078]">{goal.category}</p>
                    <h2 className="font-display text-base font-bold text-[#111322] mt-0.5">
                      {goal.name}
                    </h2>
                  </div>

                  {isAllocated && (
                    <motion.span
                      initial={reducedMotion ? false : { opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="inline-flex items-center gap-1 text-[11px] font-mono-tabular font-semibold text-[#0B7D5F] whitespace-nowrap shrink-0"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>+{formatPoisha(goal.addedAllocationPoisha)}</span>
                    </motion.span>
                  )}
                </div>

                <div className="relative z-10 space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <AnimatedNumber
                      valuePoisha={currentAllocated}
                      stepPoisha={100}
                      className="font-mono-tabular font-semibold text-[#111322]"
                    />
                    <span className="font-mono-tabular text-[#5A6078]">
                      Target {formatPoisha(goal.targetPoisha)} ({pct}%)
                    </span>
                  </div>

                  <div className="w-full h-2.5 rounded-full overflow-hidden bg-[#111815]/[0.07]">
                    <motion.div
                      initial={false}
                      animate={{ width: `${pct}%` }}
                      transition={{
                        type: "spring",
                        stiffness: 180,
                        damping: 26,
                      }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: goal.accentColor }}
                    />
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </div>
  );
};
