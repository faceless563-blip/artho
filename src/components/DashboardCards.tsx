import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  Target,
  Trash2,
  Wallet,
} from "lucide-react";
import { GHIBLI_GOALS_MEADOW } from "../constants/assets";
import { SavingsGoalStub, TransactionRecord } from "../types/ledger";
import {
  DonutSlice,
  MonthlySeriesPoint,
  formatDisplayDate,
  formatMonthYearLabel,
} from "../utils/finance";
import {
  formatMultiCurrencyMinor,
  formatPoisha,
  formatPoishaCompact,
} from "../utils/money";
import { AnimatedNumber } from "./AnimatedNumber";
import { CategoryIcon } from "./CategoryIcon";

/* -------------------------------------------------------------------------- */
/*  MonthStepperPill                                                          */
/* -------------------------------------------------------------------------- */
interface MonthStepperPillProps {
  yearMonth: string;
  onPrev: () => void;
  onNext: () => void;
}

export const MonthStepperPill: React.FC<MonthStepperPillProps> = ({
  yearMonth,
  onPrev,
  onNext,
}) => {
  return (
    <div className="artho-card inline-flex items-center rounded-lg p-0.5 shadow-xs">
      <button
        type="button"
        onClick={onPrev}
        aria-label="Previous month"
        className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors duration-150 cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <span className="px-3 type-label font-semibold text-[var(--text-primary)] whitespace-nowrap min-w-[126px] text-center">
        {formatMonthYearLabel(yearMonth)}
      </span>
      <button
        type="button"
        onClick={onNext}
        aria-label="Next month"
        className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors duration-150 cursor-pointer"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  AvailableBalanceHeroCard                                                  */
/* -------------------------------------------------------------------------- */
interface AvailableBalanceHeroCardProps {
  availableBalancePoisha: number;
  startingBalancePoisha: number;
  totalIncomePoisha: number;
  totalExpensePoisha: number;
  accountName: string;
}

export const AvailableBalanceHeroCard: React.FC<
  AvailableBalanceHeroCardProps
> = ({
  availableBalancePoisha,
  startingBalancePoisha,
  totalIncomePoisha,
  totalExpensePoisha,
  accountName,
}) => {
  return (
    <motion.section
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 350, damping: 28 }}
      aria-label="Available Balance"
      className="artho-hero relative rounded-xl p-5 text-white overflow-hidden flex flex-col justify-between min-h-[164px] transition-all duration-300 hover:shadow-[0_0_30px_rgba(99,102,241,0.25)]"
    >
      {/* Subtle hairline sparkline */}
      <svg
        className="pointer-events-none absolute bottom-8 right-0 w-[55%] h-20 opacity-25"
        viewBox="0 0 240 90"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M6 76 C45 72, 68 48, 102 52 C136 56, 154 28, 192 24 C210 22, 222 16, 228 14"
          stroke="rgba(255,255,255,0.65)"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <circle cx="228" cy="14" r="3" fill="#A5B4FC" />
      </svg>

      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="type-eyebrow text-[#9DA4C2]">
            Available Balance · {accountName}
          </p>
          <AnimatedNumber
            data-testid="available-balance-value"
            valuePoisha={availableBalancePoisha}
            className="mt-2.5 type-balance-hero text-white block font-mono-tabular"
          />
        </div>

        <div
          className="w-9 h-9 rounded-lg shrink-0 flex items-center justify-center bg-white/[0.08] border border-white/10"
          aria-hidden="true"
        >
          <Wallet className="w-4 h-4 text-[#C7D2FE]" />
        </div>
      </div>

      <div className="relative z-10 mt-5 pt-3 border-t border-white/10">
        <p
          data-testid="balance-formula-pill"
          className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 type-meta text-[#9DA4C2]"
        >
          <span>
            Start{" "}
            <span className="font-mono-tabular font-medium text-[#E2E7F7]">
              {formatPoishaCompact(startingBalancePoisha)}
            </span>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            In{" "}
            <span className="font-mono-tabular font-medium text-[#E2E7F7]">
              {formatPoishaCompact(totalIncomePoisha)}
            </span>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Out{" "}
            <span className="font-mono-tabular font-medium text-[#E2E7F7]">
              {formatPoishaCompact(totalExpensePoisha)}
            </span>
          </span>
        </p>
      </div>
    </motion.section>
  );
};

/* -------------------------------------------------------------------------- */
/*  IncomeSummaryCard & ExpenseSummaryCard                                    */
/* -------------------------------------------------------------------------- */
interface SummaryCardProps {
  label: string;
  amountPoisha: number;
  momDeltaPercent: number | null;
  fallbackText: string;
  testId?: string;
}

export const IncomeSummaryCard: React.FC<SummaryCardProps> = ({
  label,
  amountPoisha,
  momDeltaPercent,
  fallbackText,
  testId,
}) => {
  const captionText =
    momDeltaPercent !== null
      ? `${momDeltaPercent >= 0 ? "+" : "−"}${Math.abs(momDeltaPercent)}% vs last month`
      : fallbackText;

  return (
    <motion.section
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 350, damping: 28 }}
      aria-label={label}
      className="artho-card rounded-xl p-3.5 tablet:p-5 flex flex-col justify-between min-h-[140px] tablet:min-h-[164px] min-w-0 transition-all duration-300 hover:shadow-[0_0_25px_rgba(52,211,153,0.18)]"
    >
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <p className="type-label text-[var(--text-muted)] truncate">
            {label}
          </p>
          <div
            className="w-7 h-7 tablet:w-8 tablet:h-8 rounded-lg shrink-0 flex items-center justify-center border"
            style={{
              backgroundColor: "var(--income-soft)",
              borderColor: "var(--income-border)",
              color: "var(--income-fg)",
            }}
            aria-hidden="true"
          >
            <ArrowDownLeft className="w-3.5 h-3.5 tablet:w-4 tablet:h-4" strokeWidth={2} />
          </div>
        </div>

        <AnimatedNumber
          data-testid={testId}
          valuePoisha={amountPoisha}
          className="mt-2 type-kpi-value text-[var(--text-primary)] block font-mono-tabular break-words"
        />
      </div>

      <div className="mt-4 pt-3 border-t border-[var(--divider-subtle)]">
        <p
          className="type-meta font-medium leading-snug"
          style={{
            color:
              momDeltaPercent !== null
                ? "var(--income-fg)"
                : "var(--text-muted)",
          }}
        >
          {captionText}
        </p>
      </div>
    </motion.section>
  );
};

export const ExpenseSummaryCard: React.FC<SummaryCardProps> = ({
  label,
  amountPoisha,
  momDeltaPercent,
  fallbackText,
  testId,
}) => {
  const captionText =
    momDeltaPercent !== null
      ? `${momDeltaPercent >= 0 ? "+" : "−"}${Math.abs(momDeltaPercent)}% vs last month`
      : fallbackText;

  return (
    <motion.section
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 350, damping: 28 }}
      aria-label={label}
      className="artho-card rounded-xl p-3.5 tablet:p-5 flex flex-col justify-between min-h-[140px] tablet:min-h-[164px] min-w-0 transition-all duration-300 hover:shadow-[0_0_25px_rgba(251,113,133,0.18)]"
    >
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <p className="type-label text-[var(--text-muted)] truncate">
            {label}
          </p>
          <div
            className="w-7 h-7 tablet:w-8 tablet:h-8 rounded-lg shrink-0 flex items-center justify-center border"
            style={{
              backgroundColor: "var(--expense-soft)",
              borderColor: "var(--expense-border)",
              color: "var(--expense-fg)",
            }}
            aria-hidden="true"
          >
            <ArrowUpRight className="w-3.5 h-3.5 tablet:w-4 tablet:h-4" strokeWidth={2} />
          </div>
        </div>

        <AnimatedNumber
          data-testid={testId}
          valuePoisha={amountPoisha}
          className="mt-2 type-kpi-value text-[var(--text-primary)] block font-mono-tabular break-words"
        />
      </div>

      <div className="mt-4 pt-3 border-t border-[var(--divider-subtle)]">
        <p
          className="type-meta font-medium leading-snug"
          style={{
            color:
              momDeltaPercent !== null
                ? "var(--expense-fg)"
                : "var(--text-muted)",
          }}
        >
          {captionText}
        </p>
      </div>
    </motion.section>
  );
};

/* -------------------------------------------------------------------------- */
/*  SpendingDonutOverview                                                     */
/* -------------------------------------------------------------------------- */
interface SpendingDonutOverviewProps {
  slices: DonutSlice[];
  totalExpensePoisha: number;
  monthLabel: string;
}

export const SpendingDonutOverview: React.FC<SpendingDonutOverviewProps> = ({
  slices,
  totalExpensePoisha,
  monthLabel,
}) => {
  const size = 160;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const gapPx = slices.length > 1 ? 4 : 0;

  let cumulativeOffset = 0;

  return (
    <motion.section
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 350, damping: 28 }}
      aria-label="Spending Overview"
      className="artho-card @container rounded-xl p-5 flex flex-col justify-between transition-all duration-300 hover:shadow-[0_0_25px_rgba(99,102,241,0.18)]"
    >
      <div className="flex items-baseline justify-between gap-2 mb-4">
        <h2 className="type-section-heading text-[var(--text-primary)]">
          Spending Overview
        </h2>
        <span className="type-meta text-[var(--text-muted)]">{monthLabel}</span>
      </div>

      <div className="flex flex-col @[330px]:flex-row items-center gap-4 desktop:gap-5">
        <div className="relative w-[132px] h-[132px] desktop:w-[156px] desktop:h-[156px] shrink-0">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full h-full -rotate-90"
            role="img"
            aria-label={`Spending breakdown donut chart totaling ${formatPoishaCompact(totalExpensePoisha)}`}
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="var(--donut-track)"
              strokeWidth={strokeWidth}
            />

            {totalExpensePoisha > 0 &&
              slices.map((slice) => {
                const rawLength =
                  (slice.amountPoisha / totalExpensePoisha) * circumference;
                const drawLength = Math.max(0, rawLength - gapPx);
                const dashArray = `${drawLength} ${circumference - drawLength}`;
                const dashOffset = -cumulativeOffset;
                cumulativeOffset += rawLength;

                return (
                  <circle
                    key={slice.category}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={dashArray}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="butt"
                  />
                );
              })}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none">
            <span className="type-eyebrow text-[var(--text-muted)]">
              Total Spent
            </span>
            <span className="mt-1 text-[17px] tablet:text-[19px] font-semibold tracking-tight text-[var(--text-primary)] font-mono-tabular leading-tight">
              {formatPoishaCompact(totalExpensePoisha)}
            </span>
          </div>
        </div>

        <div className="w-full min-w-0 flex-1 space-y-2.5">
          {slices.map((slice) => (
              <div
                key={slice.category}
                className="flex items-baseline justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0 self-center"
                    style={{ backgroundColor: slice.color }}
                    aria-hidden="true"
                  />
                  <span className="type-label truncate text-[var(--text-primary)]">
                    {slice.category}
                  </span>
                </div>
                <div className="flex items-baseline gap-2.5 shrink-0 font-mono-tabular">
                  <span className="type-tx-amount text-[var(--text-primary)]">
                    {formatPoishaCompact(slice.amountPoisha)}
                  </span>
                  <span className="type-meta text-[var(--text-muted)] w-8 text-right">
                    {slice.percent}%
                  </span>
                </div>
              </div>
            ))}
        </div>
      </div>
    </motion.section>
  );
};

/* -------------------------------------------------------------------------- */
/*  IncomeVsExpenseChart (5-month bar chart)                                  */
/* -------------------------------------------------------------------------- */
interface IncomeVsExpenseChartProps {
  series: MonthlySeriesPoint[];
  activeMonth: string;
  onSelectMonth: (yearMonth: string) => void;
}

export const IncomeVsExpenseChart: React.FC<IncomeVsExpenseChartProps> = ({
  series,
  activeMonth,
  onSelectMonth,
}) => {
  const peakPoisha = series.reduce(
    (max, p) => Math.max(max, p.incomePoisha, p.expensePoisha),
    0,
  );
  const scaleMax = peakPoisha > 0 ? peakPoisha : 100_000;
  const halfPoisha = Math.trunc(scaleMax / 2);

  return (
    <motion.section
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 350, damping: 28 }}
      aria-label="Monthly Trend"
      className="artho-card rounded-xl p-5 flex flex-col justify-between transition-all duration-300 hover:shadow-[0_0_25px_rgba(99,102,241,0.18)]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <div className="flex items-baseline gap-2.5">
          <h2 className="type-section-heading text-[var(--text-primary)]">
            Monthly Trend
          </h2>
          <span className="type-meta text-[var(--text-muted)]">
            Peak{" "}
            <span className="font-mono-tabular font-medium text-[var(--text-primary)]">
              {formatPoishaCompact(peakPoisha)}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-3 type-label text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-sm"
              style={{ backgroundColor: "var(--income-fg)" }}
              aria-hidden="true"
            />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-sm"
              style={{ backgroundColor: "var(--expense-fg)" }}
              aria-hidden="true"
            />
            Expenses
          </span>
        </div>
      </div>

      <div className="flex items-stretch gap-3">
        <div className="flex flex-col justify-between text-[11px] text-[var(--text-muted)] font-mono-tabular py-1 text-right min-w-[44px] h-[144px]">
          <span>{peakPoisha > 0 ? formatPoishaCompact(peakPoisha) : "—"}</span>
          <span>{peakPoisha > 0 ? formatPoishaCompact(halfPoisha) : "—"}</span>
          <span>৳0</span>
        </div>

        <div className="relative flex-1 h-[144px] flex flex-col justify-between">
          <div
            className="pointer-events-none absolute inset-0 flex flex-col justify-between py-1"
            aria-hidden="true"
          >
            <div className="border-t border-dashed border-[var(--divider-subtle)] w-full" />
            <div className="border-t border-dashed border-[var(--divider-subtle)] w-full" />
            <div className="border-t border-dashed border-[var(--divider-subtle)] w-full" />
          </div>

          <div className="relative z-10 grid grid-cols-5 gap-2 items-end h-full pt-1 pb-0.5">
            {series.map((point) => {
              const incPct =
                peakPoisha > 0
                  ? Math.round((point.incomePoisha / scaleMax) * 100)
                  : 0;
              const expPct =
                peakPoisha > 0
                  ? Math.round((point.expensePoisha / scaleMax) * 100)
                  : 0;

              return (
                <div
                  key={point.yearMonth}
                  className="h-full flex items-end justify-center gap-1.5"
                >
                  <div
                    title={`${point.label} Income: ${formatPoisha(point.incomePoisha)}`}
                    className="w-3 tablet:w-3.5 rounded-t-sm transition-transform duration-200"
                    style={{
                      height:
                        point.incomePoisha > 0
                          ? `${Math.max(4, incPct)}%`
                          : "3px",
                      opacity: point.incomePoisha > 0 ? 1 : 0.25,
                      backgroundColor: "var(--income-fg)",
                    }}
                  />
                  <div
                    title={`${point.label} Expenses: ${formatPoisha(point.expensePoisha)}`}
                    className="w-3 tablet:w-3.5 rounded-t-sm transition-transform duration-200"
                    style={{
                      height:
                        point.expensePoisha > 0
                          ? `${Math.max(4, expPct)}%`
                          : "3px",
                      opacity: point.expensePoisha > 0 ? 1 : 0.25,
                      backgroundColor: "var(--expense-fg)",
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-3 pl-[54px] grid grid-cols-5 gap-1.5">
        {series.map((point) => {
          const isActive = point.yearMonth === activeMonth;
          return (
            <button
              key={point.yearMonth}
              type="button"
              onClick={() => onSelectMonth(point.yearMonth)}
              className={`py-1 px-1 rounded-md text-[11px] font-semibold transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                isActive
                  ? "bg-[var(--accent)] text-white shadow-xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
              }`}
            >
              {point.label}
            </button>
          );
        })}
      </div>
    </motion.section>
  );
};

/* -------------------------------------------------------------------------- */
/*  QuickActionsCard & GoalsComingSoonCard                                    */
/* -------------------------------------------------------------------------- */
interface QuickActionsCardProps {
  onAddIncome: () => void;
  onAddExpense: () => void;
  variant?: "column" | "mobile-row";
}

export const QuickActionsCard: React.FC<QuickActionsCardProps> = ({
  onAddIncome,
  onAddExpense,
  variant = "column",
}) => {
  if (variant === "mobile-row") {
    return (
      <div className="grid grid-cols-2 gap-3">
        <motion.button
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={onAddIncome}
          className="artho-card rounded-xl px-3.5 py-3 flex items-center gap-2.5 text-left cursor-pointer transition-all hover:shadow-[0_0_20px_rgba(52,211,153,0.18)]"
        >
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border"
            style={{
              backgroundColor: "var(--income-soft)",
              borderColor: "var(--income-border)",
              color: "var(--income-fg)",
            }}
          >
            <Plus className="w-4 h-4" />
          </span>
          <span className="text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap">
            Add Income
          </span>
        </motion.button>

        <motion.button
          whileHover={{ y: -2 }}
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={onAddExpense}
          className="artho-card rounded-xl px-3.5 py-3 flex items-center gap-2.5 text-left cursor-pointer transition-all hover:shadow-[0_0_20px_rgba(251,113,133,0.18)]"
        >
          <span
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border"
            style={{
              backgroundColor: "var(--expense-soft)",
              borderColor: "var(--expense-border)",
              color: "var(--expense-fg)",
            }}
          >
            <Plus className="w-4 h-4" />
          </span>
          <span className="text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap">
            Add Expense
          </span>
        </motion.button>
      </div>
    );
  }

  return (
    <motion.section
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 350, damping: 28 }}
      aria-label="Quick Actions"
      className="artho-card rounded-xl overflow-hidden transition-all duration-300 hover:shadow-[0_0_25px_rgba(99,102,241,0.18)]"
    >
      <div className="px-5 pt-4 pb-2">
        <h2 className="type-section-heading text-[var(--text-primary)]">
          Quick Actions
        </h2>
      </div>

      <div className="divide-y divide-[var(--divider-subtle)]">
        <button
          type="button"
          onClick={onAddIncome}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--surface-subtle)] transition-colors duration-150 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: "var(--income-soft)",
                borderColor: "var(--income-border)",
                color: "var(--income-fg)",
              }}
            >
              <ArrowDownLeft className="w-4 h-4" />
            </span>
            <span className="type-tx-title text-[var(--text-primary)]">
              Add Income
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
        </button>

        <button
          type="button"
          onClick={onAddExpense}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[var(--surface-subtle)] transition-colors duration-150 cursor-pointer"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: "var(--expense-soft)",
                borderColor: "var(--expense-border)",
                color: "var(--expense-fg)",
              }}
            >
              <ArrowUpRight className="w-4 h-4" />
            </span>
            <span className="type-tx-title text-[var(--text-primary)]">
              Add Expense
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
        </button>
      </div>
    </motion.section>
  );
};

interface GoalsComingSoonCardProps {
  goals?: SavingsGoalStub[];
  onOpenGoals?: () => void;
}

export const GoalsComingSoonCard: React.FC<GoalsComingSoonCardProps> = ({
  goals = [],
  onOpenGoals,
}) => {
  const [imgError, setImgError] = useState(false);
  const totalReservedPoisha = goals.reduce(
    (sum, g) => sum + (g.status !== "completed" ? g.allocatedMinorUnits : 0),
    0,
  );

  return (
    <motion.section
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 350, damping: 28 }}
      aria-label="Savings Goals"
      onClick={onOpenGoals}
      className={`artho-card rounded-xl p-4 tablet:p-5 flex items-center gap-4 transition-all duration-300 hover:shadow-[0_0_25px_rgba(16,185,129,0.2)] ${
        onOpenGoals ? "cursor-pointer" : ""
      }`}
    >
      <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 border border-[var(--border-subtle)] bg-[var(--surface-subtle)] flex items-center justify-center">
        {!imgError ? (
          <img
            src={GHIBLI_GOALS_MEADOW}
            alt="Glass coin jar with tiny sprout in a sunlit meadow"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <Target className="w-5 h-5 text-[var(--text-muted)]" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="type-eyebrow text-[var(--income-fg)]">
          {goals.length} Active {goals.length === 1 ? "Goal" : "Goals"}
        </p>
        <h3 className="type-feature-title text-[var(--text-primary)] mt-1 flex items-center justify-between gap-2">
          <span>Savings Goals</span>
          {onOpenGoals && (
            <ArrowRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          )}
        </h3>
        <p className="mt-1 type-body text-[var(--text-muted)]">
          {totalReservedPoisha > 0 ? (
            <>
              <span className="font-mono-tabular font-semibold text-[var(--income-fg)]">
                {formatPoisha(totalReservedPoisha)}
              </span>{" "}
              reserved across your goal jars.
            </>
          ) : (
            "Reserve money for laptops, travel, and planned goals."
          )}
        </p>
      </div>
    </motion.section>
  );
};

/* -------------------------------------------------------------------------- */
/*  TransactionRow                                                            */
/* -------------------------------------------------------------------------- */
interface TransactionRowProps {
  transaction: TransactionRecord;
  onEdit: (tx: TransactionRecord) => void;
  onDelete?: (tx: TransactionRecord) => void;
  index?: number;
}

export const TransactionRow: React.FC<TransactionRowProps> = ({
  transaction,
  onEdit,
  onDelete,
}) => {
  const isIncome = transaction.type === "INCOME";

  return (
    <div className="flex items-center justify-between gap-3 py-3 px-2 rounded-lg hover:bg-[var(--surface-subtle)] transition-colors duration-150">
      <button
        type="button"
        onClick={() => onEdit(transaction)}
        className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
        aria-label={`Edit ${transaction.description}`}
      >
        <CategoryIcon
          category={transaction.category}
          type={transaction.type}
        />
        <div className="min-w-0 flex-1">
          <p className="type-tx-title text-[var(--text-primary)] truncate">
            {transaction.description}
          </p>
          <p className="type-meta text-[var(--text-muted)] truncate mt-0.5">
            {transaction.category} · {formatDisplayDate(transaction.dateIso)}
          </p>
        </div>
      </button>

      <div className="flex items-center gap-2 shrink-0">
        <span
          className="type-tx-amount whitespace-nowrap"
          style={{
            color: isIncome ? "var(--income-fg)" : "var(--expense-fg)",
          }}
        >
          {isIncome
            ? formatMultiCurrencyMinor(
                transaction.amountPoisha,
                transaction.currency,
                { showPlus: true },
              )
            : formatMultiCurrencyMinor(
                -transaction.amountPoisha,
                transaction.currency,
              )}
        </span>

        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(transaction)}
            aria-label={`Delete ${transaction.description}`}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--expense-fg)] hover:bg-[var(--expense-soft)] transition-colors duration-150 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
