import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  Plus,
  ReceiptText,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import {
  CurrencyCode,
  DONUT_PALETTE,
  TransactionRecord,
  TransactionType,
} from "../types/ledger";
import {
  AnalyticsCategoryStat,
  AnalyticsPeriodPreset,
  AnalyticsReport,
  AnalyticsTrendBucket,
  filterDrilldownTransactions,
} from "../utils/analytics";
import {
  formatCurrencyCompact,
  formatMultiCurrencyMinor,
  getCurrencySymbol,
} from "../utils/money";
import { TransactionRow } from "./DashboardCards";

interface AnalyticsViewProps {
  report: AnalyticsReport;
  availableCurrencies: CurrencyCode[];
  selectedCurrency: CurrencyCode;
  onSelectCurrency: (currency: CurrencyCode) => void;
  selectedAccountId: string;
  onSelectAccount: (accountId: string) => void;
  periodPreset: AnalyticsPeriodPreset;
  onSelectPeriodPreset: (preset: AnalyticsPeriodPreset) => void;
  customStartDate: string;
  customEndDate: string;
  onCustomStartDateChange: (val: string) => void;
  onCustomEndDateChange: (val: string) => void;
  selectableAccounts: Array<{
    id: string;
    name: string;
    currency: CurrencyCode;
    archived?: boolean;
  }>;
  totalLedgerTransactionsCount: number;
  onOpenAdd: (type: TransactionType) => void;
  onEditTransaction: (tx: TransactionRecord) => void;
  onRequestDelete: (tx: TransactionRecord) => void;
}

const PERIOD_OPTIONS: Array<{ value: AnalyticsPeriodPreset; label: string }> = [
  { value: "THIS_WEEK", label: "This week" },
  { value: "THIS_MONTH", label: "This month" },
  { value: "PREVIOUS_MONTH", label: "Previous month" },
  { value: "LAST_3_MONTHS", label: "Last 3 months" },
  { value: "LAST_6_MONTHS", label: "Last 6 months" },
  { value: "THIS_YEAR", label: "This year" },
  { value: "PREVIOUS_YEAR", label: "Previous year" },
  { value: "CUSTOM", label: "Custom" },
];

function formatDeltaLabel(
  deltaMinor: number,
  percent: number | null,
  currency: CurrencyCode,
  hasBaseline: boolean,
): string {
  const amtText = formatMultiCurrencyMinor(deltaMinor, currency, {
    showPlus: true,
  });
  if (!hasBaseline) {
    return `${amtText} · No prior data`;
  }
  if (percent === null) {
    return `${amtText} · Prior 0`;
  }
  const pctSign = percent >= 0 ? "+" : "−";
  return `${amtText} (${pctSign}${Math.abs(percent)}%)`;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  report,
  availableCurrencies,
  selectedCurrency,
  onSelectCurrency,
  selectedAccountId,
  onSelectAccount,
  periodPreset,
  onSelectPeriodPreset,
  customStartDate,
  customEndDate,
  onCustomStartDateChange,
  onCustomEndDateChange,
  selectableAccounts,
  totalLedgerTransactionsCount,
  onOpenAdd,
  onEditTransaction,
  onRequestDelete,
}) => {
  const [chartMode, setChartMode] = useState<"bars" | "line">("bars");
  const [drillCategory, setDrillCategory] = useState<string | null>(null);
  const [drillType, setDrillType] = useState<TransactionType | null>(null);
  const [drillBucketKey, setDrillBucketKey] = useState<string | null>(null);

  const currency = report.currency;
  const fmt = (minor: number, showPlus?: boolean) =>
    formatMultiCurrencyMinor(minor, currency, { showPlus });
  const fmtCompact = (minor: number) => formatCurrencyCompact(minor, currency);

  const selectedBucket = useMemo(
    () => report.trendBuckets.find((b) => b.key === drillBucketKey) ?? null,
    [report.trendBuckets, drillBucketKey],
  );

  const top4DonutCategories = useMemo(
    () =>
      report.donutSlices
        .filter((s) => s.category !== "Others")
        .map((s) => s.category),
    [report.donutSlices],
  );

  const drilldownTransactions = useMemo(
    () =>
      filterDrilldownTransactions(report.matchingTransactions, {
        category: drillCategory,
        type: drillType,
        donutSliceCategories:
          drillCategory === "Others" ? top4DonutCategories : undefined,
        bucketRange: selectedBucket
          ? {
              startDateIso: selectedBucket.startDateIso,
              endDateIso: selectedBucket.endDateIso,
            }
          : null,
      }),
    [
      report.matchingTransactions,
      drillCategory,
      drillType,
      top4DonutCategories,
      selectedBucket,
    ],
  );

  const hasDrillFilter =
    drillCategory !== null || drillType !== null || selectedBucket !== null;

  const clearDrillFilter = () => {
    setDrillCategory(null);
    setDrillType(null);
    setDrillBucketKey(null);
  };

  const handleToggleCategoryDrill = (
    category: string,
    type?: TransactionType,
  ) => {
    if (drillCategory === category && (!type || drillType === type)) {
      setDrillCategory(null);
      setDrillType(null);
    } else {
      setDrillCategory(category);
      setDrillType(type ?? null);
    }
  };

  const handleToggleBucketDrill = (bucket: AnalyticsTrendBucket) => {
    setDrillBucketKey((prev) => (prev === bucket.key ? null : bucket.key));
  };

  const activeAccountLabel =
    selectedAccountId === "ALL"
      ? `All ${currency} accounts`
      : (selectableAccounts.find((a) => a.id === selectedAccountId)?.name ??
        `Account (${currency})`);

  const netPositive = report.totals.netCashFlowMinor >= 0;
  const peakTrendMinor = report.trendBuckets.reduce(
    (max, b) => Math.max(max, b.incomeMinor, b.expenseMinor),
    0,
  );
  const scaleMax = peakTrendMinor > 0 ? peakTrendMinor : 10_000;

  return (
    <div className="space-y-6">
      {/* Header & Multi-Currency / Period Filter Toolbar */}
      <div className="flex flex-col desktop:flex-row desktop:items-end justify-between gap-4">
        <div>
          <h1 className="type-page-title text-[var(--text-primary)]">
            Analytics
          </h1>
          <p className="type-body text-[var(--text-muted)] mt-1">
            {report.period.current.label} · {currency} · {activeAccountLabel}
          </p>
        </div>

        {/* Currency Switcher (Strict single-currency analysis) */}
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Currency filter"
            className="inline-flex items-center p-1 rounded-lg border"
            style={{
              backgroundColor: "var(--surface-subtle)",
              borderColor: "var(--border-subtle)",
            }}
          >
            {availableCurrencies.map((code) => {
              const active = selectedCurrency === code;
              return (
                <button
                  key={code}
                  type="button"
                  data-testid={`analytics-currency-${code}`}
                  onClick={() => {
                    onSelectCurrency(code);
                    clearDrillFilter();
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[var(--surface-card)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {getCurrencySymbol(code)} {code}
                </button>
              );
            })}
          </div>

          {/* Account Filter within Selected Currency */}
          <select
            aria-label="Filter analytics by account"
            data-testid="analytics-account-select"
            value={selectedAccountId}
            onChange={(e) => {
              onSelectAccount(e.target.value);
              clearDrillFilter();
            }}
            className="px-3 py-2 rounded-lg text-xs font-medium border text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            style={{
              backgroundColor: "var(--surface-card)",
              borderColor: "var(--border-subtle)",
            }}
          >
            <option value="ALL">All {currency} accounts</option>
            {selectableAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({acc.currency})
                {acc.archived ? " — Archived" : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Period Selector Bar */}
      <section
        aria-label="Reporting period"
        className="artho-card rounded-xl p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {PERIOD_OPTIONS.map((opt) => {
            const active = periodPreset === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                data-testid={`analytics-period-${opt.value}`}
                onClick={() => {
                  onSelectPeriodPreset(opt.value);
                  clearDrillFilter();
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-[var(--accent)] border-[var(--accent)] text-white"
                    : "border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {periodPreset === "CUSTOM" && (
          <div className="space-y-2 pt-1">
            <div className="grid grid-cols-1 tablet:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="analytics-custom-start"
                  className="block type-meta text-[var(--text-muted)] mb-1"
                >
                  From Date
                </label>
                <input
                  id="analytics-custom-start"
                  type="date"
                  value={customStartDate}
                  onChange={(e) => {
                    onCustomStartDateChange(e.target.value);
                    clearDrillFilter();
                  }}
                  className="w-full px-3 py-2 rounded-lg text-sm border text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  style={{
                    backgroundColor: "var(--input-bg)",
                    borderColor: "var(--input-border)",
                  }}
                />
              </div>

              <div>
                <label
                  htmlFor="analytics-custom-end"
                  className="block type-meta text-[var(--text-muted)] mb-1"
                >
                  To Date
                </label>
                <input
                  id="analytics-custom-end"
                  type="date"
                  value={customEndDate}
                  onChange={(e) => {
                    onCustomEndDateChange(e.target.value);
                    clearDrillFilter();
                  }}
                  className="w-full px-3 py-2 rounded-lg text-sm border text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  style={{
                    backgroundColor: "var(--input-bg)",
                    borderColor: "var(--input-border)",
                  }}
                />
              </div>
            </div>
            {!report.period.isValid && report.period.validationError && (
              <p role="alert" className="type-meta text-[var(--expense-fg)]">
                {report.period.validationError}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Genuine Empty State when selected filter has zero ordinary transactions */}
      {report.totals.totalCount === 0 ? (
        <section
          data-testid="analytics-empty-state"
          className="artho-card rounded-xl p-8 tablet:p-10 text-center space-y-4"
        >
          <div className="w-11 h-11 rounded-lg mx-auto flex items-center justify-center bg-[var(--surface-subtle)] text-[var(--text-muted)]">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div className="max-w-md mx-auto space-y-1.5">
            <h2 className="type-feature-title text-[var(--text-primary)]">
              No {currency} transactions in {report.period.current.label}
            </h2>
            <p className="type-body text-[var(--text-muted)]">
              {totalLedgerTransactionsCount === 0
                ? "Record income or expense transactions to generate spending trends, category breakdowns, and period comparisons."
                : "Try selecting another reporting period, currency, or account — or record a new transaction in this window."}
            </p>
            <p className="type-meta text-[var(--text-muted)] pt-1">
              Starting balances, internal transfers, currency exchanges, and
              savings goal moves are excluded from income and expense analytics.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onOpenAdd("INCOME")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#0B7D5F] hover:brightness-110 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Income</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenAdd("EXPENSE")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Expense</span>
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Row 1: 4-Column Financial Summary Strip */}
          <div className="grid grid-cols-1 tablet:grid-cols-2 desktop:grid-cols-4 gap-4">
            <section className="artho-card rounded-xl p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <p className="type-label text-[var(--text-muted)]">
                  Income ({currency})
                </p>
                <span
                  className="w-7 h-7 rounded-lg flex items-center justify-center border"
                  style={{
                    backgroundColor: "var(--income-soft)",
                    borderColor: "var(--income-border)",
                    color: "var(--income-fg)",
                  }}
                >
                  <ArrowDownLeft className="w-3.5 h-3.5" />
                </span>
              </div>
              <p
                data-testid="analytics-total-income"
                className="mt-2 type-kpi-value font-mono-tabular"
                style={{ color: "var(--income-fg)" }}
              >
                {fmt(report.totals.incomeMinor)}
              </p>
              <p className="mt-2.5 type-meta text-[var(--text-muted)]">
                {report.totals.incomeCount}{" "}
                {report.totals.incomeCount === 1 ? "entry" : "entries"} ·{" "}
                {report.previousComparison.hasData &&
                report.previousComparison.incomeDeltaPercent !== null
                  ? `${report.previousComparison.incomeDeltaPercent >= 0 ? "+" : "−"}${Math.abs(report.previousComparison.incomeDeltaPercent)}% vs prior`
                  : "Excludes starting balances"}
              </p>
            </section>

            <section className="artho-card rounded-xl p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <p className="type-label text-[var(--text-muted)]">
                  Expenses ({currency})
                </p>
                <span
                  className="w-7 h-7 rounded-lg flex items-center justify-center border"
                  style={{
                    backgroundColor: "var(--expense-soft)",
                    borderColor: "var(--expense-border)",
                    color: "var(--expense-fg)",
                  }}
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <p
                data-testid="analytics-total-expenses"
                className="mt-2 type-kpi-value font-mono-tabular"
                style={{ color: "var(--expense-fg)" }}
              >
                {fmt(report.totals.expenseMinor)}
              </p>
              <p className="mt-2.5 type-meta text-[var(--text-muted)]">
                {report.totals.expenseCount}{" "}
                {report.totals.expenseCount === 1 ? "entry" : "entries"} ·{" "}
                {report.previousComparison.hasData &&
                report.previousComparison.expenseDeltaPercent !== null
                  ? `${report.previousComparison.expenseDeltaPercent >= 0 ? "+" : "−"}${Math.abs(report.previousComparison.expenseDeltaPercent)}% vs prior`
                  : "Excludes goal reserves"}
              </p>
            </section>

            <section className="artho-card rounded-xl p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <p className="type-label text-[var(--text-muted)]">
                  Net Cash Flow ({currency})
                </p>
                <span className="type-meta font-semibold text-[var(--text-muted)]">
                  {netPositive ? "Surplus" : "Deficit"}
                </span>
              </div>
              <p
                data-testid="analytics-net-cash-flow"
                className="mt-2 type-kpi-value font-mono-tabular"
                style={{
                  color: netPositive ? "var(--income-fg)" : "var(--expense-fg)",
                }}
              >
                {fmt(report.totals.netCashFlowMinor, true)}
              </p>
              <p className="mt-2.5 type-meta text-[var(--text-muted)]">
                Income minus expenses · {report.totals.totalCount} total
              </p>
            </section>

            <section className="artho-card rounded-xl p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <p className="type-label text-[var(--text-muted)]">
                  Daily Avg Spend ({currency})
                </p>
                <TrendingUp className="w-4 h-4 text-[var(--text-muted)]" />
              </div>
              <p className="mt-2 type-kpi-value font-mono-tabular text-[var(--text-primary)]">
                {fmt(report.totals.avgDailyExpenseMinor)}
              </p>
              <p className="mt-2.5 type-meta text-[var(--text-muted)]">
                {report.totals.savingsRatePercent !== null
                  ? `${report.totals.savingsRatePercent}% of income retained`
                  : `Across ${report.period.current.dayCount} days`}
              </p>
            </section>
          </div>

          {/* Row 2: Spending & Income Trend Chart + Category Donut */}
          <div className="grid grid-cols-1 desktop:grid-cols-[1.35fr_1fr] gap-4">
            <section
              aria-label="Income and spending over time"
              className="artho-card rounded-xl p-5 flex flex-col justify-between space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="type-section-heading text-[var(--text-primary)]">
                    Cash Flow Trend
                  </h2>
                  <p className="type-meta text-[var(--text-muted)] mt-0.5">
                    Peak {fmtCompact(peakTrendMinor)} {currency} · Select an
                    interval to inspect entries
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="hidden tablet:flex items-center gap-3 type-label text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-sm"
                        style={{ backgroundColor: "var(--income-fg)" }}
                      />
                      Income
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-sm"
                        style={{ backgroundColor: "var(--expense-fg)" }}
                      />
                      Expenses
                    </span>
                  </div>

                  <div
                    role="group"
                    aria-label="Chart display mode"
                    className="inline-flex items-center p-0.5 rounded-lg border"
                    style={{
                      backgroundColor: "var(--surface-subtle)",
                      borderColor: "var(--border-subtle)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setChartMode("bars")}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                        chartMode === "bars"
                          ? "bg-[var(--surface-card)] text-[var(--text-primary)] shadow-xs"
                          : "text-[var(--text-muted)]"
                      }`}
                    >
                      Bars
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMode("line")}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                        chartMode === "line"
                          ? "bg-[var(--surface-card)] text-[var(--text-primary)] shadow-xs"
                          : "text-[var(--text-muted)]"
                      }`}
                    >
                      Line
                    </button>
                  </div>
                </div>
              </div>

              {chartMode === "bars" ? (
                <div className="space-y-3">
                  <div className="flex items-stretch gap-3">
                    <div className="flex flex-col justify-between text-[11px] text-[var(--text-muted)] font-mono-tabular py-1 text-right min-w-[54px] h-[168px]">
                      <span>
                        {peakTrendMinor > 0 ? fmtCompact(peakTrendMinor) : "—"}
                      </span>
                      <span>
                        {peakTrendMinor > 0
                          ? fmtCompact(Math.trunc(scaleMax / 2))
                          : "—"}
                      </span>
                      <span>{getCurrencySymbol(currency)}0</span>
                    </div>

                    <div className="relative flex-1 h-[168px] flex flex-col justify-between">
                      <div
                        className="pointer-events-none absolute inset-0 flex flex-col justify-between py-1"
                        aria-hidden="true"
                      >
                        <div className="border-t border-dashed border-[var(--divider-subtle)] w-full" />
                        <div className="border-t border-dashed border-[var(--divider-subtle)] w-full" />
                        <div className="border-t border-dashed border-[var(--divider-subtle)] w-full" />
                      </div>

                      <div
                        className="relative z-10 grid gap-2 items-end h-full pt-1 pb-0.5"
                        style={{
                          gridTemplateColumns: `repeat(${Math.max(1, report.trendBuckets.length)}, minmax(0, 1fr))`,
                        }}
                      >
                        {report.trendBuckets.map((bucket) => {
                          const incPct =
                            peakTrendMinor > 0
                              ? Math.round((bucket.incomeMinor / scaleMax) * 100)
                              : 0;
                          const expPct =
                            peakTrendMinor > 0
                              ? Math.round((bucket.expenseMinor / scaleMax) * 100)
                              : 0;
                          const isSelected = drillBucketKey === bucket.key;

                          return (
                            <button
                              key={bucket.key}
                              type="button"
                              onClick={() => handleToggleBucketDrill(bucket)}
                              title={`${bucket.label}: Income ${fmt(bucket.incomeMinor)} · Expenses ${fmt(bucket.expenseMinor)}`}
                              className={`h-full flex items-end justify-center gap-1 rounded-md px-1 transition-colors cursor-pointer ${
                                isSelected
                                  ? "bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]"
                                  : "hover:bg-[var(--surface-subtle)]/70"
                              }`}
                            >
                              <span
                                className="w-2.5 tablet:w-3.5 rounded-t-sm block"
                                style={{
                                  height:
                                    bucket.incomeMinor > 0
                                      ? `${Math.max(4, incPct)}%`
                                      : "3px",
                                  opacity: bucket.incomeMinor > 0 ? 1 : 0.22,
                                  backgroundColor: "var(--income-fg)",
                                }}
                              />
                              <span
                                className="w-2.5 tablet:w-3.5 rounded-t-sm block"
                                style={{
                                  height:
                                    bucket.expenseMinor > 0
                                      ? `${Math.max(4, expPct)}%`
                                      : "3px",
                                  opacity: bucket.expenseMinor > 0 ? 1 : 0.22,
                                  backgroundColor: "var(--expense-fg)",
                                }}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div
                    className="pl-[66px] grid gap-1.5"
                    style={{
                      gridTemplateColumns: `repeat(${Math.max(1, report.trendBuckets.length)}, minmax(0, 1fr))`,
                    }}
                  >
                    {report.trendBuckets.map((bucket) => {
                      const isSelected = drillBucketKey === bucket.key;
                      return (
                        <button
                          key={bucket.key}
                          type="button"
                          onClick={() => handleToggleBucketDrill(bucket)}
                          className={`py-1 px-1 rounded-md text-[11px] font-medium truncate cursor-pointer text-center ${
                            isSelected
                              ? "bg-[var(--accent)] text-white"
                              : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          {bucket.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <TrendSvgLineChart
                  buckets={report.trendBuckets}
                  scaleMax={scaleMax}
                  currency={currency}
                  selectedKey={drillBucketKey}
                  onSelectBucket={handleToggleBucketDrill}
                />
              )}
            </section>

            {/* Category Spending Donut with Click-to-Drill-Down */}
            <section
              aria-label="Spending breakdown by category"
              className="artho-card rounded-xl p-5 flex flex-col justify-between space-y-4"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="type-section-heading text-[var(--text-primary)]">
                  Spending Breakdown
                </h2>
                <span className="type-meta text-[var(--text-muted)]">
                  {report.donutSlices.length}{" "}
                  {report.donutSlices.length === 1 ? "group" : "groups"}
                </span>
              </div>

              {report.donutSlices.length === 0 ? (
                <p className="type-body text-[var(--text-muted)] py-8 text-center">
                  No {currency} expenses in {report.period.current.label}.
                </p>
              ) : (
                <div className="flex flex-col tablet:flex-row desktop:flex-col items-center gap-5">
                  <AnalyticsDonutSvg
                    slices={report.donutSlices}
                    totalMinor={report.totals.expenseMinor}
                    currency={currency}
                    selectedCategory={drillCategory}
                    onSelectSlice={(category) =>
                      handleToggleCategoryDrill(category, "EXPENSE")
                    }
                  />

                  <div className="w-full space-y-1.5">
                    {report.donutSlices.map((slice) => {
                      const active =
                        drillCategory === slice.category &&
                        drillType === "EXPENSE";
                      return (
                        <button
                          key={slice.category}
                          type="button"
                          onClick={() =>
                            handleToggleCategoryDrill(slice.category, "EXPENSE")
                          }
                          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                            active
                              ? "bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]"
                              : "hover:bg-[var(--surface-subtle)]"
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: slice.color }}
                            />
                            <span className="type-label truncate text-[var(--text-primary)]">
                              {slice.category}
                            </span>
                          </div>
                          <div className="flex items-baseline gap-2 shrink-0 font-mono-tabular">
                            <span className="type-tx-amount text-[var(--text-primary)]">
                              {fmtCompact(slice.amountMinor)}
                            </span>
                            <span className="type-meta text-[var(--text-muted)] w-8 text-right">
                              {slice.percent}%
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Row 3: Period Comparisons + Financial Insights */}
          <div className="grid grid-cols-1 desktop:grid-cols-2 gap-4">
            <section
              aria-label="Period comparisons"
              className="artho-card rounded-xl p-5 space-y-4"
            >
              <div>
                <h2 className="type-section-heading text-[var(--text-primary)]">
                  Period Comparisons
                </h2>
                <p className="type-meta text-[var(--text-muted)] mt-0.5">
                  Comparing {report.period.current.label} in {currency}
                </p>
              </div>

              <div className="space-y-4">
                <ComparisonBlock
                  comparison={report.previousComparison}
                  currency={currency}
                />

                {report.yearOverYearComparison && (
                  <div className="pt-4 border-t border-[var(--divider-subtle)]">
                    <ComparisonBlock
                      comparison={report.yearOverYearComparison}
                      currency={currency}
                    />
                  </div>
                )}

                {report.categoryMovers.length > 0 && (
                  <div className="pt-4 border-t border-[var(--divider-subtle)] space-y-2.5">
                    <p className="type-label font-semibold text-[var(--text-primary)]">
                      Largest Category Changes vs Prior Period
                    </p>
                    <div className="space-y-1.5">
                      {report.categoryMovers.slice(0, 4).map((mover) => {
                        const increased = mover.deltaMinor > 0;
                        return (
                          <button
                            key={mover.category}
                            type="button"
                            onClick={() =>
                              handleToggleCategoryDrill(
                                mover.category,
                                "EXPENSE",
                              )
                            }
                            className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[var(--surface-subtle)] text-left transition-colors cursor-pointer"
                          >
                            <span className="type-label text-[var(--text-primary)] truncate">
                              {mover.category}
                            </span>
                            <span
                              className="type-meta font-mono-tabular font-semibold shrink-0"
                              style={{
                                color: increased
                                  ? "var(--expense-fg)"
                                  : "var(--income-fg)",
                              }}
                            >
                              {formatDeltaLabel(
                                mover.deltaMinor,
                                mover.deltaPercent,
                                currency,
                                report.previousComparison.hasData,
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section
              aria-label="Financial insights"
              className="artho-card rounded-xl p-5 space-y-4"
            >
              <div>
                <h2 className="type-section-heading text-[var(--text-primary)]">
                  Financial Insights
                </h2>
                <p className="type-meta text-[var(--text-muted)] mt-0.5">
                  Derived directly from recorded {currency} transactions
                </p>
              </div>

              {report.insights.length === 0 ? (
                <p className="type-body text-[var(--text-muted)] py-4">
                  Record transactions in this period to generate evidence-based
                  observations.
                </p>
              ) : (
                <div className="divide-y divide-[var(--divider-subtle)]">
                  {report.insights.map((insight) => {
                    const interactive = Boolean(
                      insight.categoryFilter || insight.typeFilter,
                    );
                    const toneColor =
                      insight.tone === "positive"
                        ? "var(--income-fg)"
                        : insight.tone === "negative"
                          ? "var(--expense-fg)"
                          : "var(--text-primary)";

                    return (
                      <div key={insight.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <p
                              className="type-tx-title"
                              style={{ color: toneColor }}
                            >
                              {insight.title}
                            </p>
                            <p className="type-body text-[var(--text-muted)]">
                              {insight.detail}
                            </p>
                          </div>
                          {interactive && (
                            <button
                              type="button"
                              onClick={() => {
                                if (insight.categoryFilter) {
                                  handleToggleCategoryDrill(
                                    insight.categoryFilter,
                                    insight.typeFilter,
                                  );
                                } else if (insight.typeFilter) {
                                  setDrillCategory(null);
                                  setDrillType(insight.typeFilter);
                                }
                              }}
                              className="shrink-0 text-xs font-semibold text-[var(--accent-fg)] hover:underline cursor-pointer"
                            >
                              Inspect
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Row 4: Category Progress Lists + Account Activity */}
          <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4">
            <CategoryProgressCard
              title="Expenses by Category"
              items={report.expenseBreakdown}
              currency={currency}
              barColor="var(--expense-fg)"
              emptyText={`No ${currency} expenses recorded in ${report.period.current.label}.`}
              selectedCategory={
                drillType === "EXPENSE" ? drillCategory : null
              }
              onSelectCategory={(cat) =>
                handleToggleCategoryDrill(cat, "EXPENSE")
              }
            />

            <CategoryProgressCard
              title="Income by Category"
              items={report.incomeBreakdown}
              currency={currency}
              barColor="var(--income-fg)"
              emptyText={`No ${currency} income recorded in ${report.period.current.label}.`}
              selectedCategory={drillType === "INCOME" ? drillCategory : null}
              onSelectCategory={(cat) =>
                handleToggleCategoryDrill(cat, "INCOME")
              }
            />
          </div>

          {/* Account Activity Breakdown (within selected currency) */}
          {report.accountActivity.length > 0 && (
            <section
              aria-label="Account activity breakdown"
              className="artho-card rounded-xl p-5 space-y-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="type-section-heading text-[var(--text-primary)]">
                    Account Activity ({currency})
                  </h2>
                  <p className="type-meta text-[var(--text-muted)] mt-0.5">
                    Select an account to narrow analytics · Archived accounts
                    keep historical figures
                  </p>
                </div>
                {selectedAccountId !== "ALL" && (
                  <button
                    type="button"
                    onClick={() => onSelectAccount("ALL")}
                    className="text-xs font-semibold text-[var(--accent-fg)] hover:underline cursor-pointer"
                  >
                    Show all {currency} accounts
                  </button>
                )}
              </div>

              <div className="divide-y divide-[var(--divider-subtle)]">
                {report.accountActivity.map((acc) => {
                  const isSelected = selectedAccountId === acc.accountId;
                  return (
                    <button
                      key={acc.accountId}
                      type="button"
                      onClick={() =>
                        onSelectAccount(isSelected ? "ALL" : acc.accountId)
                      }
                      className={`w-full py-3 px-2 rounded-lg flex flex-col tablet:flex-row tablet:items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[var(--accent-soft)]"
                          : "hover:bg-[var(--surface-subtle)]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Wallet className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                        <div className="min-w-0">
                          <p className="type-tx-title text-[var(--text-primary)] truncate">
                            {acc.accountName}
                            {acc.archived ? " (Archived)" : ""}
                          </p>
                          <p className="type-meta text-[var(--text-muted)]">
                            {acc.transactionCount}{" "}
                            {acc.transactionCount === 1 ? "entry" : "entries"} ·{" "}
                            {acc.currency}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 font-mono-tabular text-xs">
                        <span style={{ color: "var(--income-fg)" }}>
                          In {fmt(acc.incomeMinor)}
                        </span>
                        <span style={{ color: "var(--expense-fg)" }}>
                          Out {fmt(acc.expenseMinor)}
                        </span>
                        <span className="font-semibold text-[var(--text-primary)]">
                          Net {fmt(acc.netCashFlowMinor, true)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Row 5: Interactive Transaction Drill-Down */}
          <section
            aria-label="Analytics transaction drill-down"
            data-testid="analytics-drilldown-section"
            className="artho-card rounded-xl p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="type-section-heading text-[var(--text-primary)]">
                  Matching Transactions
                </h2>
                <p className="type-meta text-[var(--text-muted)] mt-0.5">
                  <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                    {drilldownTransactions.length}
                  </span>{" "}
                  {drilldownTransactions.length === 1 ? "entry" : "entries"}
                  {drillCategory ? ` · Category: ${drillCategory}` : ""}
                  {drillType ? ` · ${drillType === "INCOME" ? "Income" : "Expenses"}` : ""}
                  {selectedBucket ? ` · Window: ${selectedBucket.label}` : ""}
                </p>
              </div>

              {hasDrillFilter && (
                <button
                  type="button"
                  data-testid="clear-drilldown-btn"
                  onClick={clearDrillFilter}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear selection</span>
                </button>
              )}
            </div>

            {drilldownTransactions.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <ReceiptText className="w-5 h-5 mx-auto text-[var(--text-muted)]" />
                <p className="type-body text-[var(--text-muted)]">
                  No transactions match the selected interval or category filter.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--divider-subtle)]">
                {drilldownTransactions.map((tx) => (
                  <TransactionRow
                    key={tx.id}
                    transaction={tx}
                    onEdit={onEditTransaction}
                    onDelete={onRequestDelete}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Subcomponents                                                             */
/* -------------------------------------------------------------------------- */

const CategoryProgressCard: React.FC<{
  title: string;
  items: AnalyticsCategoryStat[];
  currency: CurrencyCode;
  barColor: string;
  emptyText: string;
  selectedCategory: string | null;
  onSelectCategory: (category: string) => void;
}> = ({
  title,
  items,
  currency,
  barColor,
  emptyText,
  selectedCategory,
  onSelectCategory,
}) => {
  return (
    <section className="artho-card rounded-xl p-5 space-y-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="type-section-heading text-[var(--text-primary)]">
          {title}
        </h2>
        <span className="type-meta text-[var(--text-muted)]">
          <span className="font-mono-tabular font-medium text-[var(--text-primary)]">
            {items.length}
          </span>{" "}
          {items.length === 1 ? "category" : "categories"}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="type-body text-[var(--text-muted)] py-4">{emptyText}</p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const ratio = Math.max(0.03, Math.min(1, item.percent / 100));
            const isSelected = selectedCategory === item.category;
            return (
              <button
                key={item.category}
                type="button"
                onClick={() => onSelectCategory(item.category)}
                className={`w-full text-left p-2 -mx-2 rounded-lg space-y-1.5 transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]"
                    : "hover:bg-[var(--surface-subtle)]"
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <div className="min-w-0">
                    <span className="type-tx-title text-[var(--text-primary)] truncate">
                      {item.category}
                    </span>
                    <span className="ml-2 type-meta text-[var(--text-muted)]">
                      {item.count} {item.count === 1 ? "entry" : "entries"}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2.5 shrink-0 font-mono-tabular">
                    <span className="type-tx-amount text-[var(--text-primary)]">
                      {formatMultiCurrencyMinor(item.amountMinor, currency)}
                    </span>
                    <span className="type-meta text-[var(--text-muted)] w-9 text-right">
                      {item.percent}%
                    </span>
                  </div>
                </div>

                <div
                  className="h-2 w-full rounded-full overflow-hidden"
                  style={{ backgroundColor: "var(--donut-track)" }}
                >
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: ratio }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full w-full origin-left rounded-full"
                    style={{ backgroundColor: barColor }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};

const ComparisonBlock: React.FC<{
  comparison: AnalyticsReport["previousComparison"];
  currency: CurrencyCode;
}> = ({ comparison, currency }) => {
  const fmt = (val: number, showPlus?: boolean) =>
    formatMultiCurrencyMinor(val, currency, { showPlus });

  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-2">
        <p className="type-label font-semibold text-[var(--text-primary)]">
          {comparison.label}
        </p>
        <span className="type-meta text-[var(--text-muted)]">
          {comparison.range.label}
        </span>
      </div>

      {!comparison.hasData ? (
        <p className="type-meta text-[var(--text-muted)]">
          No {currency} transactions recorded during {comparison.range.label}.
        </p>
      ) : (
        <div className="grid grid-cols-1 tablet:grid-cols-3 gap-2.5 text-xs">
          <div className="p-2.5 rounded-lg bg-[var(--surface-subtle)] space-y-0.5">
            <p className="type-meta text-[var(--text-muted)]">Prior Income</p>
            <p className="font-mono-tabular font-semibold text-[var(--text-primary)]">
              {fmt(comparison.incomeMinor)}
            </p>
            <p
              className="type-meta font-mono-tabular"
              style={{
                color:
                  comparison.incomeDeltaMinor >= 0
                    ? "var(--income-fg)"
                    : "var(--expense-fg)",
              }}
            >
              {formatDeltaLabel(
                comparison.incomeDeltaMinor,
                comparison.incomeDeltaPercent,
                currency,
                comparison.hasData,
              )}
            </p>
          </div>

          <div className="p-2.5 rounded-lg bg-[var(--surface-subtle)] space-y-0.5">
            <p className="type-meta text-[var(--text-muted)]">Prior Expenses</p>
            <p className="font-mono-tabular font-semibold text-[var(--text-primary)]">
              {fmt(comparison.expenseMinor)}
            </p>
            <p
              className="type-meta font-mono-tabular"
              style={{
                color:
                  comparison.expenseDeltaMinor <= 0
                    ? "var(--income-fg)"
                    : "var(--expense-fg)",
              }}
            >
              {formatDeltaLabel(
                comparison.expenseDeltaMinor,
                comparison.expenseDeltaPercent,
                currency,
                comparison.hasData,
              )}
            </p>
          </div>

          <div className="p-2.5 rounded-lg bg-[var(--surface-subtle)] space-y-0.5">
            <p className="type-meta text-[var(--text-muted)]">Prior Net</p>
            <p className="font-mono-tabular font-semibold text-[var(--text-primary)]">
              {fmt(comparison.netCashFlowMinor, true)}
            </p>
            <p
              className="type-meta font-mono-tabular"
              style={{
                color:
                  comparison.netDeltaMinor >= 0
                    ? "var(--income-fg)"
                    : "var(--expense-fg)",
              }}
            >
              {fmt(comparison.netDeltaMinor, true)} net diff
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

const AnalyticsDonutSvg: React.FC<{
  slices: AnalyticsReport["donutSlices"];
  totalMinor: number;
  currency: CurrencyCode;
  selectedCategory: string | null;
  onSelectSlice: (category: string) => void;
}> = ({ slices, totalMinor, currency, selectedCategory, onSelectSlice }) => {
  const size = 160;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const gapPx = slices.length > 1 ? 4 : 0;
  let cumulativeOffset = 0;

  return (
    <div className="relative w-[152px] h-[152px] shrink-0">
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full h-full -rotate-90"
        role="img"
        aria-label={`Expenses donut totaling ${formatCurrencyCompact(totalMinor, currency)}`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--donut-track)"
          strokeWidth={strokeWidth}
        />

        {totalMinor > 0 &&
          slices.map((slice, idx) => {
            const rawLength = (slice.amountMinor / totalMinor) * circumference;
            const drawLength = Math.max(0, rawLength - gapPx);
            const dashArray = `${drawLength} ${circumference - drawLength}`;
            const dashOffset = -cumulativeOffset;
            cumulativeOffset += rawLength;
            const isDimmed =
              selectedCategory !== null && selectedCategory !== slice.category;

            return (
              <circle
                key={slice.category}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={slice.color || DONUT_PALETTE[idx % DONUT_PALETTE.length]}
                strokeWidth={strokeWidth}
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                strokeLinecap="butt"
                opacity={isDimmed ? 0.35 : 1}
                className="cursor-pointer transition-opacity duration-150"
                onClick={() => onSelectSlice(slice.category)}
              />
            );
          })}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none">
        <span className="type-eyebrow text-[var(--text-muted)]">
          Total Spent
        </span>
        <span className="mt-1 text-[17px] font-semibold tracking-tight text-[var(--text-primary)] font-mono-tabular leading-tight">
          {formatCurrencyCompact(totalMinor, currency)}
        </span>
      </div>
    </div>
  );
};

const TrendSvgLineChart: React.FC<{
  buckets: AnalyticsTrendBucket[];
  scaleMax: number;
  currency: CurrencyCode;
  selectedKey: string | null;
  onSelectBucket: (bucket: AnalyticsTrendBucket) => void;
}> = ({ buckets, scaleMax, currency, selectedKey, onSelectBucket }) => {
  const width = 560;
  const height = 168;
  const padX = 16;
  const padY = 14;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;
  const count = buckets.length;

  const getX = (idx: number) =>
    count <= 1 ? padX + plotW / 2 : padX + (idx / (count - 1)) * plotW;
  const getY = (val: number) =>
    padY + plotH - Math.min(1, Math.max(0, val / scaleMax)) * plotH;

  const incPath = buckets
    .map((b, i) => `${i === 0 ? "M" : "L"} ${getX(i)} ${getY(b.incomeMinor)}`)
    .join(" ");
  const expPath = buckets
    .map((b, i) => `${i === 0 ? "M" : "L"} ${getX(i)} ${getY(b.expenseMinor)}`)
    .join(" ");

  return (
    <div className="space-y-2">
      <div className="flex items-stretch gap-3">
        <div className="flex flex-col justify-between text-[11px] text-[var(--text-muted)] font-mono-tabular py-1 text-right min-w-[54px] h-[168px]">
          <span>{formatCurrencyCompact(scaleMax, currency)}</span>
          <span>{formatCurrencyCompact(Math.trunc(scaleMax / 2), currency)}</span>
          <span>{getCurrencySymbol(currency)}0</span>
        </div>

        <div className="flex-1 h-[168px]">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-full overflow-visible"
            preserveAspectRatio="none"
          >
            {[0, 0.5, 1].map((frac) => {
              const y = padY + plotH * frac;
              return (
                <line
                  key={frac}
                  x1={padX}
                  x2={width - padX}
                  y1={y}
                  y2={y}
                  stroke="var(--divider-subtle)"
                  strokeDasharray="4 4"
                />
              );
            })}

            {buckets.length > 0 && (
              <>
                <path
                  d={incPath}
                  fill="none"
                  stroke="var(--income-fg)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={expPath}
                  fill="none"
                  stroke="var(--expense-fg)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {buckets.map((b, i) => {
                  const x = getX(i);
                  const active = selectedKey === b.key;
                  return (
                    <g
                      key={b.key}
                      className="cursor-pointer"
                      onClick={() => onSelectBucket(b)}
                    >
                      <circle
                        cx={x}
                        cy={getY(b.incomeMinor)}
                        r={active ? 5 : 3.5}
                        fill="var(--income-fg)"
                      />
                      <circle
                        cx={x}
                        cy={getY(b.expenseMinor)}
                        r={active ? 5 : 3.5}
                        fill="var(--expense-fg)"
                      />
                    </g>
                  );
                })}
              </>
            )}
          </svg>
        </div>
      </div>

      <div
        className="pl-[66px] grid gap-1"
        style={{
          gridTemplateColumns: `repeat(${Math.max(1, buckets.length)}, minmax(0, 1fr))`,
        }}
      >
        {buckets.map((bucket) => {
          const active = selectedKey === bucket.key;
          return (
            <button
              key={bucket.key}
              type="button"
              onClick={() => onSelectBucket(bucket)}
              className={`py-1 px-1 rounded-md text-[11px] font-medium truncate cursor-pointer text-center ${
                active
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              {bucket.shortLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
};
