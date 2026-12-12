import React from "react";
import { motion } from "framer-motion";
import type { Scene02CharacterPhase } from "../../utils/onboardingState";

interface Scene02FrustratedCharacterProps {
  phase: Scene02CharacterPhase;
  reducedMotion: boolean;
}

export const Scene02FrustratedCharacter: React.FC<
  Scene02FrustratedCharacterProps
> = ({ phase, reducedMotion }) => {
  const isInspectingOrSettled = phase === "inspecting" || phase === "settled";
  const isSettled = phase === "settled";

  return (
    <div
      data-testid="scene02-character-stage"
      data-phase={phase}
      aria-hidden="true"
      className="relative w-full max-w-[460px] mx-auto select-none"
    >
      {/* Subtle frosted floor aura anchoring the character below the headline */}
      <div
        className="pointer-events-none absolute inset-x-10 bottom-2 h-16 rounded-full blur-2xl opacity-80"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(11, 93, 70, 0.16) 0%, rgba(138, 109, 59, 0.13) 55%, transparent 100%)",
        }}
      />

      <svg
        viewBox="0 0 400 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto max-h-[275px] tablet:max-h-[330px] desktop:max-h-[360px] overflow-visible"
      >
        <defs>
          <linearGradient
            id="arthoGroundGlass"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.68" />
            <stop offset="55%" stopColor="#EFECE2" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#E1ECE6" stopOpacity="0.58" />
          </linearGradient>

          <linearGradient
            id="arthoJacketGrad"
            x1="-20"
            y1="-78"
            x2="24"
            y2="8"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#0E7558" />
            <stop offset="100%" stopColor="#094A38" />
          </linearGradient>

          <linearGradient
            id="arthoTrouserGrad"
            x1="0"
            y1="0"
            x2="0"
            y2="84"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#2A3732" />
            <stop offset="100%" stopColor="#18211E" />
          </linearGradient>

          <linearGradient
            id="arthoLeatherOuter"
            x1="0"
            y1="-15"
            x2="0"
            y2="15"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#9C7B45" />
            <stop offset="100%" stopColor="#6D5228" />
          </linearGradient>

          <linearGradient
            id="arthoLeatherInner"
            x1="0"
            y1="-12"
            x2="0"
            y2="12"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#CCA978" />
            <stop offset="100%" stopColor="#A6824E" />
          </linearGradient>
        </defs>

        {/* Glassmorphic floor platform ellipse */}
        <ellipse
          cx="200"
          cy="268"
          rx="132"
          ry="18"
          fill="url(#arthoGroundGlass)"
          stroke="#FFFFFF"
          strokeOpacity="0.76"
          strokeWidth="1.25"
        />
        <ellipse
          cx="200"
          cy="270"
          rx="132"
          ry="18"
          fill="none"
          stroke="#111815"
          strokeOpacity="0.08"
          strokeWidth="1"
        />

        {/* Dynamic ground shadow tracking the walking character */}
        <g transform="translate(198, 267)">
          <motion.ellipse
            cx="0"
            cy="0"
            rx="46"
            ry="7.5"
            fill="#111815"
            style={{ transformOrigin: "0px 0px" }}
            initial={
              reducedMotion ? false : { x: -170, opacity: 0.08, scaleX: 0.85 }
            }
            animate={
              reducedMotion
                ? { x: 0, opacity: 0.16, scaleX: 1 }
                : {
                    x: 0,
                    opacity: isInspectingOrSettled ? 0.16 : 0.13,
                    scaleX: isInspectingOrSettled
                      ? 1
                      : [0.88, 1.05, 0.88, 1.05, 1],
                  }
            }
            transition={{
              x: { duration: 1.55, ease: [0.22, 1, 0.36, 1] },
              opacity: { duration: 0.45 },
              scaleX: { duration: 1.55, ease: "easeInOut" },
            }}
          />
        </g>

        {/* Animated Editorial Vector Man (Walks in from left, stops, opens thin empty wallet) */}
        <motion.g
          style={{ transformOrigin: "0px 0px" }}
          initial={reducedMotion ? false : { x: -170, opacity: 0 }}
          animate={
            reducedMotion
              ? { x: 0, opacity: 1, y: 0 }
              : {
                  x: 0,
                  opacity: 1,
                  y:
                    phase === "entering"
                      ? [0, -7, 0, -6, 0, -4, 0]
                      : isSettled
                        ? [0, 1.8, 0]
                        : 0,
                }
          }
          transition={
            reducedMotion
              ? { duration: 0 }
              : {
                  x: { duration: 1.55, ease: [0.22, 1, 0.36, 1] },
                  opacity: { duration: 0.4, ease: "easeOut" },
                  y:
                    phase === "entering"
                      ? { duration: 1.55, ease: "easeInOut" }
                      : { duration: 3.4, repeat: Infinity, ease: "easeInOut" },
                }
          }
        >
          {/* Local Character Hip Origin at (194, 174) -> feet touch y = 174 + 92 = 266 */}
          <g transform="translate(194, 174)">
            {/* Back Leg (local pivot at 0,0) */}
            <g transform="translate(-7, 0)">
              <motion.g
                style={{ transformOrigin: "0px 0px" }}
                animate={
                  reducedMotion
                    ? { rotate: 4 }
                    : phase === "entering"
                      ? { rotate: [18, -16, 14, -10, 4] }
                      : { rotate: 4 }
                }
                transition={{ duration: 1.5, ease: "easeInOut" }}
              >
                <path
                  d="M-8 -4 L7 -3 L4 75 L-9 75 Z"
                  fill="#1E2824"
                  stroke="#111815"
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                />
                <rect
                  x="-8"
                  y="74"
                  width="11"
                  height="6"
                  rx="2"
                  fill="#EAE4D6"
                  stroke="#111815"
                  strokeWidth="1.6"
                />
                <path
                  d="M-11 79 C-11 77, 4 77, 9 81 L20 85 C22 86, 21 90, 17 90 L-11 90 C-13 90, -13 84, -11 79 Z"
                  fill="#111815"
                />
                <path
                  d="M-12 88.5 L19 88.5"
                  stroke="#FAF8F2"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </motion.g>
            </g>

            {/* Front Leg (local pivot at 0,0) */}
            <g transform="translate(6, 0)">
              <motion.g
                style={{ transformOrigin: "0px 0px" }}
                animate={
                  reducedMotion
                    ? { rotate: -3 }
                    : phase === "entering"
                      ? { rotate: [-18, 16, -14, 10, -3] }
                      : { rotate: -3 }
                }
                transition={{ duration: 1.5, ease: "easeInOut" }}
              >
                <path
                  d="M-9 -4 L9 -4 L10 76 L-7 76 Z"
                  fill="url(#arthoTrouserGrad)"
                  stroke="#111815"
                  strokeWidth="2.1"
                  strokeLinejoin="round"
                />
                <path
                  d="M1 6 L2 68"
                  stroke="#FAF8F2"
                  strokeOpacity="0.14"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                />
                <rect
                  x="-6"
                  y="75"
                  width="12"
                  height="6"
                  rx="2"
                  fill="#F3EFE4"
                  stroke="#111815"
                  strokeWidth="1.6"
                />
                <path
                  d="M-8 80 C-8 78, 8 78, 13 82 L24 86 C26 87, 25 91, 21 91 L-8 91 C-10 91, -10 85, -8 80 Z"
                  fill="#111815"
                />
                <path
                  d="M-9 89.5 L23 89.5"
                  stroke="#FAF8F2"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </motion.g>
            </g>

            {/* Upper Torso Assembly (pivots cleanly at waist 0,0) */}
            <motion.g
              style={{ transformOrigin: "0px 0px" }}
              animate={
                reducedMotion
                  ? { rotate: 4 }
                  : isInspectingOrSettled
                    ? { rotate: isSettled ? [4, 5.5, 4] : 4.5 }
                    : { rotate: 1 }
              }
              transition={
                isSettled && !reducedMotion
                  ? { duration: 3.4, repeat: Infinity, ease: "easeInOut" }
                  : { duration: 0.65, ease: [0.22, 1, 0.36, 1] }
              }
            >
              {/* Back Arm reaching forward to hold right side of wallet at (50, -40) */}
              <g transform="translate(13, -68)">
                <motion.g
                  style={{ transformOrigin: "0px 0px" }}
                  animate={
                    reducedMotion
                      ? { rotate: 0 }
                      : phase === "entering"
                        ? { rotate: [14, -10, 10, 0] }
                        : { rotate: 0 }
                  }
                  transition={{ duration: 1.5, ease: "easeInOut" }}
                >
                  <path
                    d="M0 0 C12 12, 22 24, 38 28"
                    stroke="#094D3A"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />
                  <path
                    d="M0 0 C12 12, 22 24, 38 28"
                    stroke="#111815"
                    strokeWidth="2"
                    strokeLinecap="round"
                    fill="none"
                    opacity="0.45"
                  />
                  {/* Back Hand */}
                  <circle
                    cx="40"
                    cy="28"
                    r="5.5"
                    fill="#D69F7B"
                    stroke="#111815"
                    strokeWidth="1.9"
                  />
                </motion.g>
              </g>

              {/* Torso / Forest Emerald Overshirt */}
              <path
                d="M-21 -74 C-20 -82, -10 -86, 0 -86 C11 -86, 20 -81, 21 -72 L19 2 C8 6, -10 6, -20 2 Z"
                fill="url(#arthoJacketGrad)"
                stroke="#111815"
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              {/* Cream Undershirt Placket */}
              <path
                d="M-5 -85 L7 -84 L10 -54 L2 -51 Z"
                fill="#FAF8F2"
                stroke="#111815"
                strokeWidth="1.9"
                strokeLinejoin="round"
              />
              {/* Lapel & Pocket Stitch */}
              <path
                d="M-6 -83 L1 -50 L2 3"
                stroke="#111815"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <rect
                x="-14"
                y="-50"
                width="9"
                height="11"
                rx="2"
                fill="#0B7D5F"
                fillOpacity="0.48"
                stroke="#073D2E"
                strokeWidth="1.3"
              />

              {/* Neck & Head Assembly (firmly anchored at collar 1, -83) */}
              <g transform="translate(1, -83)">
                <motion.g
                  style={{ transformOrigin: "0px 0px" }}
                  animate={
                    reducedMotion
                      ? { rotate: 11 }
                      : isInspectingOrSettled
                        ? { rotate: isSettled ? [11, 14, 11] : 12 }
                        : { rotate: -1 }
                  }
                  transition={
                    isSettled && !reducedMotion
                      ? { duration: 3.4, repeat: Infinity, ease: "easeInOut" }
                      : { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
                  }
                >
                  {/* Neck tucked right into collar */}
                  <path
                    d="M-6 -14 L6 -14 L6 5 L-6 5 Z"
                    fill="#D49C77"
                    stroke="#111815"
                    strokeWidth="2"
                  />

                  {/* Head Silhouette */}
                  <path
                    d="M-15 -30 C-15 -47, 16 -49, 20 -30 C22 -20, 19 -8, 9 -5 C-3 -3, -13 -11, -15 -30 Z"
                    fill="#E7B591"
                    stroke="#111815"
                    strokeWidth="2.1"
                  />
                  {/* Jaw shadow */}
                  <path
                    d="M-9 -17 C-6 -11, 2 -8, 10 -9"
                    stroke="#C98E68"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                  {/* Ear */}
                  <path
                    d="M-15 -29 C-20 -29, -20 -19, -15 -19"
                    fill="#DEAA85"
                    stroke="#111815"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />

                  {/* Tousled Editorial Hair */}
                  <path
                    d="M-18 -29 C-21 -45, -9 -56, 7 -55 C17 -54, 24 -47, 22 -37 C16 -40, 9 -39, 2 -40 C-5 -40, -10 -35, -12 -29 Z"
                    fill="#151E1A"
                    stroke="#111815"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M6 -46 C14 -46, 20 -43, 24 -38 C19 -37, 13 -39, 6 -40"
                    fill="#151E1A"
                    stroke="#111815"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />

                  {/* Eyes peering down at wallet */}
                  <ellipse cx="4" cy="-27" rx="2.2" ry="2.6" fill="#111815" />
                  <ellipse cx="15" cy="-27" rx="2.1" ry="2.5" fill="#111815" />

                  {/* Furrowed Eyebrows (local pivot at each brow center) */}
                  <g transform="translate(3, -34)">
                    <motion.path
                      d="M-4 -1 L4 1"
                      stroke="#111815"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      style={{ transformOrigin: "0px 0px" }}
                      animate={
                        isInspectingOrSettled
                          ? { y: 1, rotate: 12 }
                          : { y: 0, rotate: 0 }
                      }
                    />
                  </g>
                  <g transform="translate(15, -34)">
                    <motion.path
                      d="M-4 1 L4 -1"
                      stroke="#111815"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      style={{ transformOrigin: "0px 0px" }}
                      animate={
                        isInspectingOrSettled
                          ? { y: 1, rotate: -12 }
                          : { y: 0, rotate: 0 }
                      }
                    />
                  </g>

                  {/* Nose */}
                  <path
                    d="M13 -26 L17 -19.5 L12 -18.5"
                    stroke="#111815"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Frustrated Mouth */}
                  <path
                    d={
                      isInspectingOrSettled
                        ? "M4 -12.5 C7 -15.5, 11.5 -15.5, 14.5 -12.5"
                        : "M5 -13.5 L13 -13.5"
                    }
                    stroke="#111815"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    fill="none"
                  />

                  {/* Editorial Frustration Marks above Brow */}
                  <motion.g
                    style={{ transformOrigin: "0px 0px" }}
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                    animate={{
                      opacity: isInspectingOrSettled ? 1 : 0,
                      y: isInspectingOrSettled ? 0 : 4,
                    }}
                    transition={{ duration: 0.4 }}
                  >
                    <path
                      d="M27 -46 L33 -52 M30 -40 L38 -42"
                      stroke="#B53342"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                    />
                    <path
                      d="M23 -51 L25 -58"
                      stroke="#8A6D3B"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                    />
                  </motion.g>
                </motion.g>
              </g>

              {/* Front Arm & Hinged Open Thin Empty Leather Wallet */}
              <g transform="translate(-10, -64)">
                <motion.g
                  style={{ transformOrigin: "0px 0px" }}
                  animate={
                    reducedMotion
                      ? { rotate: 0 }
                      : phase === "entering"
                        ? { rotate: [-12, 10, -8, 2, 0] }
                        : { rotate: 0 }
                  }
                  transition={{ duration: 1.5, ease: "easeInOut" }}
                >
                  {/* Sleeve + Forearm ending cleanly at (40, 22) */}
                  <path
                    d="M0 0 C-3 22, 6 32, 39 24"
                    stroke="#0B6D52"
                    strokeWidth="14"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M0 0 C-3 22, 6 32, 39 24"
                    stroke="#111815"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    fill="none"
                  />
                  {/* Rolled Cream Cuff */}
                  <rect
                    x="29"
                    y="16"
                    width="9"
                    height="14"
                    rx="3"
                    transform="rotate(-12 33 23)"
                    fill="#FAF8F2"
                    stroke="#111815"
                    strokeWidth="1.8"
                  />

                  {/* HINGED OPEN THIN EMPTY WALLET anchored right in his hands at (52, 20) */}
                  <g transform="translate(52, 20)">
                    <motion.g
                      style={{ transformOrigin: "0px 0px" }}
                      animate={
                        reducedMotion
                          ? { rotate: -8, scale: 1 }
                          : isInspectingOrSettled
                            ? {
                                rotate: isSettled ? [-8, -3, -8] : -8,
                                scale: 1,
                              }
                            : { rotate: 6, scale: 0.92 }
                      }
                      transition={
                        isSettled && !reducedMotion
                          ? { duration: 3.4, repeat: Infinity, ease: "easeInOut" }
                          : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
                      }
                    >
                      {/* Center Thin Dark Empty Pocket Crease */}
                      <rect
                        x="-2"
                        y="-13"
                        width="4"
                        height="26"
                        rx="1.5"
                        fill="#2A1E10"
                      />

                      {/* Left Wallet Flap (hinged strictly at x=0, y=0) */}
                      <motion.g
                        style={{ transformOrigin: "0px 0px" }}
                        animate={
                          reducedMotion
                            ? { scaleX: 1, skewY: 9 }
                            : isInspectingOrSettled
                              ? { scaleX: 1, skewY: 9 }
                              : { scaleX: 0.28, skewY: 2 }
                        }
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <path
                          d="M0 -13 L-22 -14 C-24 -14, -25 -13, -25 -11 L-25 11 C-25 13, -24 14, -22 14 L0 13 Z"
                          fill="url(#arthoLeatherOuter)"
                          stroke="#111815"
                          strokeWidth="1.9"
                          strokeLinejoin="round"
                        />
                        <rect
                          x="-21"
                          y="-9"
                          width="17"
                          height="18"
                          rx="1.5"
                          fill="url(#arthoLeatherInner)"
                          stroke="#5C4421"
                          strokeWidth="1"
                        />
                        {/* Empty Card Slits */}
                        <path
                          d="M-19 -3 L-6 -3 M-19 3 L-6 3"
                          stroke="#3C2B13"
                          strokeWidth="1.4"
                          strokeLinecap="round"
                        />
                      </motion.g>

                      {/* Right Wallet Flap (hinged strictly at x=0, y=0) */}
                      <motion.g
                        style={{ transformOrigin: "0px 0px" }}
                        animate={
                          reducedMotion
                            ? { scaleX: 1, skewY: -9 }
                            : isInspectingOrSettled
                              ? { scaleX: 1, skewY: -9 }
                              : { scaleX: 0.32, skewY: -2 }
                        }
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                      >
                        <path
                          d="M0 -13 L22 -14 C24 -14, 25 -13, 25 -11 L25 11 C25 13, 24 14, 22 14 L0 13 Z"
                          fill="url(#arthoLeatherOuter)"
                          stroke="#111815"
                          strokeWidth="1.9"
                          strokeLinejoin="round"
                        />
                        <rect
                          x="4"
                          y="-9"
                          width="17"
                          height="18"
                          rx="1.5"
                          fill="url(#arthoLeatherInner)"
                          stroke="#5C4421"
                          strokeWidth="1"
                        />
                        {/* Empty Card Slits */}
                        <path
                          d="M6 -3 L19 -3 M6 3 L19 3"
                          stroke="#3C2B13"
                          strokeWidth="1.4"
                          strokeLinecap="round"
                        />
                      </motion.g>

                      {/* Tiny Minimalist Empty-Air Puffs Floating Out of the Wallet */}
                      {isInspectingOrSettled && (
                        <motion.g
                          style={{ transformOrigin: "0px 0px" }}
                          initial={
                            reducedMotion ? { opacity: 0.7 } : { opacity: 0, y: 2 }
                          }
                          animate={
                            reducedMotion
                              ? { opacity: 0.65 }
                              : {
                                  opacity: [0, 0.85, 0],
                                  y: [2, -16, -26],
                                }
                          }
                          transition={
                            reducedMotion
                              ? { duration: 0 }
                              : {
                                  duration: 2.7,
                                  repeat: Infinity,
                                  ease: "easeOut",
                                  delay: 0.2,
                                }
                          }
                        >
                          <circle
                            cx="-3"
                            cy="-19"
                            r="2.4"
                            stroke="#8A6D3B"
                            strokeWidth="1.4"
                            fill="none"
                          />
                          <circle
                            cx="6"
                            cy="-25"
                            r="1.7"
                            stroke="#B53342"
                            strokeOpacity="0.75"
                            strokeWidth="1.3"
                            fill="none"
                          />
                        </motion.g>
                      )}
                    </motion.g>
                  </g>

                  {/* Front Hand Gripping Left/Bottom Spine of Wallet */}
                  <path
                    d="M36 20 C40 16, 48 17, 49 22 C49 27, 42 29, 36 26 Z"
                    fill="#E5B28D"
                    stroke="#111815"
                    strokeWidth="1.8"
                  />
                </motion.g>
              </g>
            </motion.g>
          </g>
        </motion.g>
      </svg>
    </div>
  );
};
