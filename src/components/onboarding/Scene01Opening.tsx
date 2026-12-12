import React, { Suspense, lazy, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ARTHO_LOGO_PRIMARY } from "../../constants/assets";

const LazyScene01ThreeCanvas = lazy(() =>
  import("./Scene01ThreeCanvas").then((mod) => ({
    default: mod.Scene01ThreeCanvas,
  })),
);

interface Scene01OpeningProps {
  reducedMotion: boolean;
  logoUrl?: string;
  onAudioCue?: (cue: "reveal") => void;
}

export const Scene01Opening: React.FC<Scene01OpeningProps> = ({
  reducedMotion,
  logoUrl,
  onAudioCue,
}) => {
  const [progress, setProgress] = useState(reducedMotion ? 0.85 : 0);

  useEffect(() => {
    onAudioCue?.("reveal");
    if (reducedMotion) {
      setProgress(0.85);
      return;
    }

    const startedAt = performance.now();
    const durationMs = 5800;
    let rafId = 0;

    const tick = (now: number) => {
      const next = Math.min(1, (now - startedAt) / durationMs);
      setProgress(next);
      if (next < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion, onAudioCue]);

  const warmWashOpacity = Math.max(0, (progress - 0.68) / 0.32) * 0.45;

  return (
    <div
      data-testid="onboarding-scene-opening"
      className="relative w-full flex-1 min-h-[calc(100dvh-152px)] flex flex-col items-center justify-end pb-14 tablet:pb-20 px-6 overflow-hidden select-none"
    >
      {/* Real-time 3D WebGL stage (lazy loaded with seamless dark fallback) */}
      <Suspense
        fallback={
          <div className="absolute inset-0 bg-[#060a09] flex items-center justify-center">
            <div className="w-24 h-24 rounded-full border border-emerald-500/20 bg-emerald-950/30" />
          </div>
        }
      >
        <LazyScene01ThreeCanvas
          reducedMotion={reducedMotion}
          progress={progress}
          logoUrl={logoUrl}
        />
      </Suspense>

      {/* Atmospheric dawn-of-clarity warm emerald wash near end of Scene 01 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: warmWashOpacity,
          background:
            "linear-gradient(180deg, rgba(16, 44, 34, 0.15) 0%, rgba(244, 241, 234, 0.22) 100%)",
        }}
      />

      {/* Lower atmospheric scrim so editorial typography stays sharp below the 3D centerpiece */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-60 tablet:h-64"
        style={{
          background:
            "linear-gradient(180deg, rgba(6, 10, 9, 0) 0%, rgba(6, 10, 9, 0.72) 55%, rgba(6, 10, 9, 0.92) 100%)",
        }}
      />

      {/* Restrained editorial brand reveal anchored cleanly below the 3D hero */}
      <div className="relative z-10 text-center max-w-xl mx-auto space-y-2.5">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 10, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className="inline-flex items-center gap-3 px-4 py-1.5 rounded-2xl bg-[#0d1915]/90 border border-emerald-400/25 shadow-lg"
        >
          <div className="w-7 h-7 rounded-xl overflow-hidden bg-white p-0.5 shrink-0 flex items-center justify-center">
            <img
              src={logoUrl || ARTHO_LOGO_PRIMARY}
              alt="Artho logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain rounded-lg"
            />
          </div>
          <span className="font-display text-base tablet:text-lg font-bold tracking-[0.18em] text-[#f5f3ec]">
            ARTHO
          </span>
        </motion.div>

        <motion.h1
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="font-display text-3xl tablet:text-5xl font-bold tracking-tight text-[#f7f5ee] leading-[1.08] [text-wrap:balance]"
        >
          Clarity for every taka.
        </motion.h1>

        <motion.p
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.65, delay: 0.65 }}
          className="text-xs tablet:text-sm text-emerald-100/80 tracking-wide"
        >
          From scattered balances to deliberate direction
        </motion.p>
      </div>
    </div>
  );
};
