import React, { useEffect } from "react";
import { motion } from "framer-motion";
import { ArrowDownLeft, ArrowUpRight, Wallet } from "lucide-react";
import { DONUT_PALETTE } from "../../types/ledger";
import {
  DEMO_EXPENSES,
  DEMO_NET_AVAILABLE_POISHA,
  DEMO_SALARY_POISHA,
  DEMO_TOTAL_EXPENSE_POISHA,
} from "../../utils/onboardingState";
import { formatPoisha, formatPoishaCompact } from "../../utils/money";
import { CategoryIcon } from "../CategoryIcon";

interface Scene03SolutionProps {
  reducedMotion: boolean;
  onAudioCue?: (cue: "organize") => void;
}

export const Scene03Solution: React.FC<Scene03SolutionProps> = ({
  reducedMotion,
  onAudioCue,
}) => {
  useEffect(() => {
    const id = window.setTimeout(() => {
      onAudioCue?.("organize");
    }, 180);
    return () => window.clearTimeout(id);
  }, [onAudioCue]);

  const topSlices = DEMO_EXPENSES.slice(0, 4).map((item, idx) => ({
    category: item.category,
    amountPoisha: item.amountPoisha,
    percent: Math.round((item.amountPoisha / DEMO_TOTAL_EXPENSE_POISHA) * 100),
    color: DONUT_PALETTE[idx] ?? DONUT_PALETTE[0],
  }));

  const size = 112;
  const stroke = 13;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  let offsetAcc = 0;

  return (
    <div
      data-testid="onboarding-scene-solution"
      className="w-full max-w-5xl mx-auto px-4 tablet:px-8 py-4 tablet:py-6 grid grid-cols-1 desktop:grid-cols-12 gap-6 desktop:gap-10 items-center"
    >
      {/* Editorial Story Copy */}
      <div className="desktop:col-span-5 space-y-4 text-center desktop:text-left">
        <p className="text-xs font-medium tracking-[0.14em] uppercase text-[#0B5D46]">
          03 · The Solution
        </p>
        <h1 className="font-display text-3xl tablet:text-5xl font-bold tracking-tight text-[#111815] leading-[1.08] [text-wrap:balance]">
          Know where your money goes.
        </h1>
        <p className="text-sm tablet:text-base text-[#49534E] leading-relaxed max-w-md mx-auto desktop:mx-0">
          ARTHO turns every raw inflow and expense into a structured dashboard:
          available cash, monthly totals, category share, and a searchable
          ledger.
        </p>
        <p className="text-xs text-[#6B756F]">
          Actual ARTHO workspace structure <span aria-hidden="true">·</span>{" "}
          Sample figures
        </p>
      </div>

      {/* Miniature Frosted Glass ARTHO Dashboard UI */}
      <div className="desktop:col-span-7 space-y-3">
        {/* Top Row: Smoked Glass Available Balance Hero + Frosted Income + Expense */}
        <div className="grid grid-cols-2 tablet:grid-cols-[1.2fr_1fr_1fr] gap-2.5 tablet:gap-3">
          <motion.div
            layoutId="artho-preview-hero-card"
            initial={reducedMotion ? false : { opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="col-span-2 tablet:col-span-1 rounded-2xl p-4 text-white backdrop-blur-xl border border-indigo-200/20 shadow-[0_20px_44px_-12px_rgba(21,24,43,0.42),inset_0_1px_0_rgba(255,255,255,0.16)] flex flex-col justify-between"
            style={{
              background:
                "linear-gradient(145deg, rgba(21, 24, 43, 0.94) 0%, rgba(18, 42, 36, 0.9) 100%)",
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#9DA4C2]">
                  Available Balance
                </p>
                <p className="mt-1.5 font-mono-tabular text-xl tablet:text-2xl font-bold tracking-tight">
                  {formatPoisha(DEMO_NET_AVAILABLE_POISHA)}
                </p>
              </div>
              <div className="w-7 h-7 rounded-lg bg-white/[0.1] border border-white/15 flex items-center justify-center shrink-0">
                <Wallet className="w-3.5 h-3.5 text-[#C7D2FE]" />
              </div>
            </div>
            <p className="mt-3 pt-2 border-t border-white/15 text-[11px] font-mono-tabular text-[#B6BDD9]">
              In {formatPoishaCompact(DEMO_SALARY_POISHA)} · Out{" "}
              {formatPoishaCompact(DEMO_TOTAL_EXPENSE_POISHA)}
            </p>
          </motion.div>

          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl p-3.5 bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/80 shadow-[0_16px_38px_-14px_rgba(17,24,21,0.12),inset_0_1px_0_rgba(255,255,255,0.92)] flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-medium text-[#4D5751]">
                Total Income
              </span>
              <span className="w-6 h-6 rounded-md bg-emerald-500/12 border border-emerald-600/20 text-[#0B7D5F] flex items-center justify-center shrink-0">
                <ArrowDownLeft className="w-3.5 h-3.5" />
              </span>
            </div>
            <p className="mt-2 font-mono-tabular text-base tablet:text-lg font-bold text-[#111322]">
              {formatPoisha(DEMO_SALARY_POISHA)}
            </p>
            <p className="mt-2 pt-1.5 border-t border-[#111815]/[0.06] text-[10px] text-[#0B7D5F] font-medium">
              Salary & inflows
            </p>
          </motion.div>

          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-2xl p-3.5 bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/80 shadow-[0_16px_38px_-14px_rgba(17,24,21,0.12),inset_0_1px_0_rgba(255,255,255,0.92)] flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-medium text-[#4D5751]">
                Total Expenses
              </span>
              <span className="w-6 h-6 rounded-md bg-rose-500/12 border border-rose-500/20 text-[#C93244] flex items-center justify-center shrink-0">
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
            <p className="mt-2 font-mono-tabular text-base tablet:text-lg font-bold text-[#111322]">
              {formatPoisha(DEMO_TOTAL_EXPENSE_POISHA)}
            </p>
            <p className="mt-2 pt-1.5 border-t border-[#111815]/[0.06] text-[10px] text-[#5A6078]">
              5 entries organized
            </p>
          </motion.div>
        </div>

        {/* Bottom Row: Animated Spending Overview Donut + Structured Transactions */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-1 tablet:grid-cols-12 gap-3"
        >
          {/* Frosted Glass Donut Breakdown */}
          <div className="tablet:col-span-6 rounded-2xl bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/80 p-4 shadow-[0_18px_44px_-16px_rgba(17,24,21,0.12),inset_0_1px_0_rgba(255,255,255,0.92)] flex flex-col justify-between gap-3">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-sm font-bold text-[#111322]">
                Spending Overview
              </h2>
              <span className="text-[11px] text-[#5A6078]">December</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative w-20 h-20 shrink-0">
                <svg
                  viewBox={`0 0 ${size} ${size}`}
                  className="w-full h-full -rotate-90"
                  aria-hidden="true"
                >
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke="rgba(17, 24, 21, 0.08)"
                    strokeWidth={stroke}
                  />
                  {topSlices.map((slice, idx) => {
                    const rawLen =
                      (slice.amountPoisha / DEMO_TOTAL_EXPENSE_POISHA) *
                      circumference;
                    const drawLen = Math.max(0, rawLen - 3);
                    const dashArray = `${drawLen} ${circumference - drawLen}`;
                    const dashOffset = -offsetAcc;
                    offsetAcc += rawLen;
                    return (
                      <motion.circle
                        key={slice.category}
                        cx={size / 2}
                        cy={size / 2}
                        r={radius}
                        fill="none"
                        stroke={slice.color}
                        strokeWidth={stroke}
                        strokeLinecap="round"
                        strokeDasharray={dashArray}
                        initial={
                          reducedMotion
                            ? { strokeDashoffset: dashOffset, opacity: 1 }
                            : { strokeDashoffset: dashOffset + drawLen, opacity: 0 }
                        }
                        animate={{ strokeDashoffset: dashOffset, opacity: 1 }}
                        transition={{
                          delay: 0.35 + idx * 0.12,
                          duration: 0.65,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      />
                    );
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[8px] uppercase tracking-wider text-[#5A6078] font-semibold">
                    Spent
                  </span>
                  <span className="text-[11px] font-mono-tabular font-bold text-[#111322]">
                    {formatPoishaCompact(DEMO_TOTAL_EXPENSE_POISHA)}
                  </span>
                </div>
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                {topSlices.map((slice) => (
                  <div
                    key={slice.category}
                    className="flex items-center justify-between gap-2 text-[11px]"
                  >
                    <span className="flex items-center gap-1.5 min-w-0 text-[#111322]">
                      <span
                        className="w-2 h-2 rounded-xs shrink-0"
                        style={{ backgroundColor: slice.color }}
                      />
                      <span className="whitespace-nowrap">{slice.category}</span>
                    </span>
                    <span className="font-mono-tabular font-semibold text-[#5A6078] shrink-0">
                      {slice.percent}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Frosted Glass Structured Transactions Feed */}
          <div className="tablet:col-span-6 rounded-2xl bg-white/62 backdrop-blur-xl backdrop-saturate-150 border border-white/80 p-4 shadow-[0_18px_44px_-16px_rgba(17,24,21,0.12),inset_0_1px_0_rgba(255,255,255,0.92)]">
            <div className="flex items-baseline justify-between mb-2">
              <h2 className="font-display text-sm font-bold text-[#111322]">
                Structured Ledger
              </h2>
              <span className="text-[11px] font-medium text-[#0B7D5F]">
                Categorized
              </span>
            </div>
            <div className="divide-y divide-[#111815]/[0.06]">
              {DEMO_EXPENSES.slice(0, 3).map((tx, idx) => (
                <motion.div
                  key={tx.id}
                  initial={reducedMotion ? false : { opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.34 + idx * 0.09, duration: 0.35 }}
                  className="py-2 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CategoryIcon category={tx.category} type={tx.type} />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#111322] truncate">
                        {tx.description}
                      </p>
                      <p className="text-[11px] text-[#5A6078] truncate">
                        {tx.category} · {tx.dateLabel}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-xs font-semibold text-[#C93244] whitespace-nowrap">
                    {formatPoisha(-tx.amountPoisha)}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
