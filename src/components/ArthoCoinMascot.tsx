import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

export type MascotMood = "wave" | "jump" | "connected";

interface ArthoCoinMascotProps {
  mood?: MascotMood;
  size?: "md" | "lg";
  showShadow?: boolean;
  className?: string;
}

export const ArthoCoinMascot: React.FC<ArthoCoinMascotProps> = ({
  mood = "wave",
  size = "lg",
  showShadow = true,
  className = "",
}) => {
  const reducedMotion = useReducedMotion();
  const [hopCount, setHopCount] = useState(0);

  const dims =
    size === "lg"
      ? "w-24 h-28 tablet:w-28 tablet:h-32 desktop:w-36 desktop:h-40"
      : "w-24 h-28 tablet:w-28 tablet:h-32";

  const entranceAnimation = reducedMotion
    ? { opacity: 1, y: 0, scaleX: 1, scaleY: 1, rotate: 0 }
    : mood === "jump"
      ? {
          opacity: [0, 1, 1, 1, 1],
          y: [64, -26, 6, -8, 0],
          scaleX: [0.85, 1.07, 0.93, 1.03, 1],
          scaleY: [1.14, 0.92, 1.06, 0.97, 1],
          rotate: [-7, 5, -3, 1.5, 0],
        }
      : {
          opacity: [0, 1, 1, 1],
          y: [-28, 6, -4, 0],
          scaleX: [0.92, 1.05, 0.98, 1],
          scaleY: [1.08, 0.94, 1.02, 1],
          rotate: [-4, 2.5, -1, 0],
        };

  return (
    <button
      type="button"
      onClick={() => setHopCount((c) => c + 1)}
      aria-label="Artho emerald coin mascot, tap to hop"
      className={`group relative inline-flex flex-col items-center justify-end select-none cursor-pointer rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${dims} ${className}`}
    >
      {/* Floating glint coins around the mascot */}
      {!reducedMotion && (
        <div
          className="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          <motion.span
            initial={{ opacity: 0, y: 8, scale: 0.6 }}
            animate={{
              opacity: [0, 0.95, 0.75, 0.95],
              y: [4, -6, 0, -5],
              rotate: [0, 12, -8, 0],
            }}
            transition={{
              duration: 3.2,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 0.2,
            }}
            className="absolute -left-2 top-3 w-5 h-5 rounded-full bg-[#FBBF24] border border-[#D97706]/50 shadow-xs flex items-center justify-center text-[10px] font-bold text-[#78350F]"
          >
            ৳
          </motion.span>
          <motion.span
            initial={{ opacity: 0, y: 10, scale: 0.6 }}
            animate={{
              opacity: [0, 0.9, 0.65, 0.9],
              y: [-2, -10, -2, -9],
              rotate: [0, -10, 8, 0],
            }}
            transition={{
              duration: 3.6,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 0.65,
            }}
            className="absolute -right-2 top-5 w-4 h-4 rounded-full bg-[#34D399] border border-[#047857]/40 shadow-xs"
          />
        </div>
      )}

      {/* Ground shadow that compresses when coin jumps */}
      {showShadow && (
        <motion.div
          aria-hidden="true"
          initial={reducedMotion ? { opacity: 0.25, scaleX: 1 } : { opacity: 0.1, scaleX: 0.55 }}
          animate={
            reducedMotion
              ? { opacity: 0.25, scaleX: 1 }
              : mood === "jump"
                ? {
                    opacity: [0.12, 0.15, 0.34, 0.22, 0.28],
                    scaleX: [0.65, 0.72, 1.08, 0.88, 1],
                  }
                : {
                    opacity: [0.12, 0.32, 0.24, 0.28],
                    scaleX: [0.7, 1.04, 0.95, 1],
                  }
          }
          transition={{ duration: 0.78, ease: [0.16, 1, 0.3, 1] }}
          className="w-20 h-3 rounded-full bg-emerald-950/35 dark:bg-black/55 blur-[2px] -mb-1"
        />
      )}

      {/* Interactive tap hop wrapper */}
      <motion.div
        key={hopCount}
        initial={
          hopCount > 0 && !reducedMotion
            ? { y: 0, scaleX: 1.08, scaleY: 0.88 }
            : false
        }
        animate={
          hopCount > 0 && !reducedMotion
            ? { y: [0, -22, 4, 0], scaleX: [1.08, 0.94, 1.04, 1], scaleY: [0.88, 1.07, 0.96, 1] }
            : { y: 0 }
        }
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        whileHover={reducedMotion ? undefined : { y: -4, scale: 1.03 }}
        whileTap={reducedMotion ? undefined : { scale: 0.94, y: 2 }}
        className="w-full h-full flex items-center justify-center"
      >
        {/* Main entrance + idle float body */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: mood === "jump" ? 64 : -28 }}
          animate={entranceAnimation}
          transition={{ duration: 0.76, ease: [0.16, 1, 0.3, 1] }}
          className="w-full h-full flex items-center justify-center"
        >
          <motion.svg
            viewBox="0 0 160 172"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="w-full h-full drop-shadow-[0_10px_18px_rgba(5,150,105,0.28)]"
            animate={
              reducedMotion
                ? undefined
                : { y: [0, -4.5, 0] }
            }
            transition={
              reducedMotion
                ? undefined
                : {
                    duration: 2.6,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: 0.8,
                  }
            }
          >
            <defs>
              <linearGradient id="arthoCoinBodyGrad" x1="28" y1="22" x2="132" y2="140" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="52%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#047857" />
              </linearGradient>
              <linearGradient id="arthoCoinRimGrad" x1="20" y1="18" x2="140" y2="146" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#A7F3D0" />
                <stop offset="100%" stopColor="#065F46" />
              </linearGradient>
              <linearGradient id="arthoCoinCrestGrad" x1="62" y1="8" x2="98" y2="34" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FDE68A" />
                <stop offset="100%" stopColor="#F59E0B" />
              </linearGradient>
            </defs>

            {/* Playful little feet */}
            <motion.g
              animate={
                reducedMotion
                  ? undefined
                  : mood === "jump"
                    ? { y: [0, 4, -2, 0] }
                    : undefined
              }
              transition={{ duration: 0.65, ease: "easeOut" }}
            >
              <rect x="54" y="136" width="16" height="16" rx="8" fill="#065F46" />
              <ellipse cx="60" cy="150" rx="11" ry="6" fill="#047857" />
              <rect x="90" y="136" width="16" height="16" rx="8" fill="#065F46" />
              <ellipse cx="100" cy="150" rx="11" ry="6" fill="#047857" />
            </motion.g>

            {/* Left arm */}
            <motion.path
              d="M32 95 C17 92 14 78 21 71 C26 66 32 72 34 81"
              stroke="#047857"
              strokeWidth="10"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="19" cy="72" r="7" fill="#34D399" stroke="#047857" strokeWidth="3" />

            {/* Right arm — waves cheerfully */}
            <motion.g
              style={{ originX: "126px", originY: "94px" }}
              animate={
                reducedMotion
                  ? undefined
                  : mood === "connected"
                    ? { rotate: [-6, 18, -8, 16, 0] }
                    : { rotate: [0, 16, -6, 14, 0] }
              }
              transition={
                reducedMotion
                  ? undefined
                  : {
                      duration: 1.5,
                      repeat: Infinity,
                      repeatDelay: 1.4,
                      ease: "easeInOut",
                    }
              }
            >
              <path
                d="M126 94 C143 85 147 64 139 55"
                stroke="#047857"
                strokeWidth="10"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="139" cy="54" r="8" fill="#A7F3D0" stroke="#047857" strokeWidth="3" />
            </motion.g>

            {/* Little top sprout / Taka crown badge */}
            <path
              d="M66 30 C67 16 74 12 80 12 C86 12 93 16 94 30 Z"
              fill="url(#arthoCoinCrestGrad)"
              stroke="#B45309"
              strokeWidth="2.5"
            />
            <text
              x="80"
              y="26"
              textAnchor="middle"
              fill="#78350F"
              fontSize="12"
              fontWeight="800"
              fontFamily="Manrope, sans-serif"
            >
              ৳
            </text>

            {/* Coin outer rim */}
            <circle
              cx="80"
              cy="86"
              r="56"
              fill="url(#arthoCoinRimGrad)"
              stroke="#064E3B"
              strokeWidth="3.5"
            />

            {/* Coin inner face */}
            <circle
              cx="80"
              cy="86"
              r="49"
              fill="url(#arthoCoinBodyGrad)"
            />

            {/* Dashed inner coin ring */}
            <circle
              cx="80"
              cy="86"
              r="43"
              stroke="#A7F3D0"
              strokeOpacity="0.55"
              strokeWidth="2"
              strokeDasharray="5 5"
            />

            {/* Crisp diagonal sheen highlight */}
            <path
              d="M46 58 C56 44 74 39 90 43"
              stroke="#ECFDF5"
              strokeOpacity="0.65"
              strokeWidth="4.5"
              strokeLinecap="round"
            />

            {/* Expressive face */}
            <g>
              {/* Left eye with natural blink */}
              <motion.g
                style={{ originX: "62px", originY: "80px" }}
                animate={
                  reducedMotion
                    ? undefined
                    : { scaleY: [1, 1, 0.12, 1, 1] }
                }
                transition={
                  reducedMotion
                    ? undefined
                    : {
                        duration: 4.2,
                        times: [0, 0.9, 0.94, 0.98, 1],
                        repeat: Infinity,
                      }
                }
              >
                <ellipse cx="62" cy="80" rx="6.5" ry="7.8" fill="#06281E" />
                <circle cx="64.2" cy="77.2" r="2.3" fill="#FFFFFF" />
                <circle cx="59.8" cy="82.4" r="1.1" fill="#A7F3D0" />
              </motion.g>

              {/* Right eye (happy wink when Google is connected!) */}
              {mood === "connected" ? (
                <path
                  d="M91 81 C94 76 101 76 104 81"
                  stroke="#06281E"
                  strokeWidth="4"
                  strokeLinecap="round"
                  fill="none"
                />
              ) : (
                <motion.g
                  style={{ originX: "98px", originY: "80px" }}
                  animate={
                    reducedMotion
                      ? undefined
                      : { scaleY: [1, 1, 0.12, 1, 1] }
                  }
                  transition={
                    reducedMotion
                      ? undefined
                      : {
                          duration: 4.2,
                          times: [0, 0.9, 0.94, 0.98, 1],
                          repeat: Infinity,
                        }
                  }
                >
                  <ellipse cx="98" cy="80" rx="6.5" ry="7.8" fill="#06281E" />
                  <circle cx="100.2" cy="77.2" r="2.3" fill="#FFFFFF" />
                  <circle cx="95.8" cy="82.4" r="1.1" fill="#A7F3D0" />
                </motion.g>
              )}

              {/* Warm cheeks */}
              <ellipse cx="50" cy="92" rx="6.5" ry="3.8" fill="#FB7185" fillOpacity="0.48" />
              <ellipse cx="110" cy="92" rx="6.5" ry="3.8" fill="#FB7185" fillOpacity="0.48" />

              {/* Big friendly smile */}
              <path
                d="M68 95 C72 104 88 104 92 95"
                stroke="#06281E"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
              {mood === "jump" && (
                <path
                  d="M71 96 C74 106 86 106 89 96 Z"
                  fill="#064E3B"
                />
              )}
            </g>
          </motion.svg>
        </motion.div>
      </motion.div>
    </button>
  );
};
