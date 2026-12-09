import React, { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ARTHO_LOGO_PRIMARY } from "../constants/assets";

interface LaunchIntroOverlayProps {
  visible: boolean;
  logoUrl?: string;
  onFinish: () => void;
}

const FLOATING_FIGURES = [
  { text: "৳18,400", x: "12%", y: "18%", delay: 0.02, color: "rgba(255,255,255,0.22)" },
  { text: "+৳28,000", x: "72%", y: "22%", delay: 0.08, color: "rgba(52,211,153,0.45)" },
  { text: "৳60,000", x: "18%", y: "74%", delay: 0.05, color: "rgba(255,255,255,0.18)" },
  { text: "−৳8,000", x: "76%", y: "70%", delay: 0.1, color: "rgba(251,113,133,0.38)" },
  { text: "৳5,000", x: "48%", y: "14%", delay: 0.12, color: "rgba(52,211,153,0.32)" },
  { text: "৳3,200", x: "44%", y: "82%", delay: 0.06, color: "rgba(255,255,255,0.20)" },
];

export const LaunchIntroOverlay: React.FC<LaunchIntroOverlayProps> = ({
  visible,
  logoUrl,
  onFinish,
}) => {
  useEffect(() => {
    if (!visible) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      onFinish();
      return;
    }

    const timer = window.setTimeout(onFinish, 1950);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
        onFinish();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [visible, onFinish]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="artho-launch-intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-label="Artho launch introduction"
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#06090b] text-white select-none"
        >
          {/* Signature dark emerald radial glow from the launch film */}
          <motion.div
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 48%, rgba(16, 185, 129, 0.26) 0%, rgba(6, 78, 59, 0.16) 36%, rgba(6, 9, 11, 0.98) 74%)",
            }}
            aria-hidden="true"
          />

          {/* Drifting background currency numbers */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {FLOATING_FIGURES.map((item) => (
              <motion.span
                key={item.text}
                initial={{ opacity: 0, y: 18, scale: 0.92 }}
                animate={{
                  opacity: [0, 0.85, 0.35],
                  y: [18, -8, -18],
                  scale: [0.92, 1, 1.04],
                }}
                transition={{
                  duration: 1.8,
                  delay: item.delay,
                  ease: "easeOut",
                }}
                className="absolute font-mono-tabular font-semibold text-lg tablet:text-2xl tracking-tight"
                style={{ left: item.x, top: item.y, color: item.color }}
              >
                {item.text}
              </motion.span>
            ))}
          </div>

          {/* Skip button */}
          <button
            type="button"
            onClick={onFinish}
            className="absolute top-5 right-5 z-20 px-3.5 py-2 rounded-lg text-xs font-medium text-white/70 hover:text-white bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 transition-colors cursor-pointer"
          >
            Skip
          </button>

          {/* Center ARTHO brand reveal */}
          <div className="relative z-10 flex flex-col items-center text-center px-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 280, damping: 24 }}
              className="w-16 h-16 rounded-2xl overflow-hidden bg-white p-1 border border-white/20 shadow-[0_0_40px_rgba(16,185,129,0.35)] mb-5 flex items-center justify-center"
            >
              <img
                src={logoUrl || ARTHO_LOGO_PRIMARY}
                alt="Artho"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-xl"
              />
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, letterSpacing: "0.45em", y: 8 }}
              animate={{ opacity: 1, letterSpacing: "0.24em", y: 0 }}
              transition={{ duration: 0.65, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="font-display text-3xl tablet:text-5xl font-extrabold text-white pl-[0.24em]"
            >
              ARTHO
            </motion.h1>

            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.38, ease: [0.16, 1, 0.3, 1] }}
              className="w-36 h-[2px] mt-4 rounded-full bg-gradient-to-r from-transparent via-emerald-400 to-transparent"
            />

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.52, ease: [0.16, 1, 0.3, 1] }}
              className="mt-4 font-display text-xs tablet:text-sm font-semibold tracking-[0.22em] text-emerald-200/85 uppercase"
            >
              Your Money. Your Direction.
            </motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
