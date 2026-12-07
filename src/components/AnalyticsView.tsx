import React from "react";
import { motion } from "motion/react";
import {
  CategorySummary,
  DonutSlice,
  MonthMetrics,
  MonthlySeriesPoint,
  formatMonthYearLabel,
} from "../utils/finance";
import { formatPoisha } from "../utils/money";
import {
  IncomeVsExpenseChart,
  MonthStepperPill,
  SpendingDonutOverview,
} from "./DashboardCards";

interface AnalyticsViewProps {
  activeMonth: string;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectMonth: (ym: string) => void;
  monthMetrics: MonthMetrics;
  donutSlices: DonutSlice[];
  fiveMonthSeries: MonthlySeriesPoint[];
}

interface CategoryProgressListProps {
  title: string;
  items: CategorySummary[];
  barColor: string;
  emptyText: string;
}

const CategoryProgressList: React.FC<CategoryProgressListProps> = ({
  title,
  items,
  barColor,
  emptyText,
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
        <div className="space-y-3.5">
          {items.map((item) => {
            const ratio = Math.max(0.03, Math.min(1, item.percent / 100));
            return (
              <div key={item.category} className="space-y-1.5">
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
                      {formatPoisha(item.amountPoisha)}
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
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full w-full origin-left rounded-full"
                    style={{ backgroundColor: barColor }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  activeMonth,
  onPrevMonth,
  onNextMonth,
  onSelectMonth,
  monthMetrics,
  donutSlices,
  fiveMonthSeries,
}) => {
  const monthLabel = formatMonthYearLabel(activeMonth);
  const netPositive = monthMetrics.netCashFlowPoisha >= 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col tablet:flex-row tablet:items-center justify-between gap-3">
        <div>
          <h1 className="type-page-title text-[var(--text-primary)]">
            Analytics
          </h1>
          <p className="type-body text-[var(--text-muted)] mt-1">
            {monthLabel} cash flow and categories
          </p>
        </div>

        <div className="self-start tablet:self-auto">
          <MonthStepperPill
            yearMonth={activeMonth}
            onPrev={onPrevMonth}
            onNext={onNextMonth}
          />
        </div>
      </div>

      {/* 3-card Month Summary */}
      <div className="grid grid-cols-1 tablet:grid-cols-3 gap-4">
        <section className="artho-card rounded-xl p-5">
          <p className="type-label text-[var(--text-muted)]">Month Income</p>
          <p
            className="mt-2 type-kpi-value"
            style={{ color: "var(--income-fg)" }}
          >
            {formatPoisha(monthMetrics.incomePoisha)}
          </p>
          <p className="mt-2.5 type-meta text-[var(--text-muted)]">
            {monthMetrics.incomeCount}{" "}
            {monthMetrics.incomeCount === 1 ? "entry" : "entries"} · Excludes
            starting balance
          </p>
        </section>

        <section className="artho-card rounded-xl p-5">
          <p className="type-label text-[var(--text-muted)]">Month Expenses</p>
          <p
            className="mt-2 type-kpi-value"
            style={{ color: "var(--expense-fg)" }}
          >
            {formatPoisha(monthMetrics.expensePoisha)}
          </p>
          <p className="mt-2.5 type-meta text-[var(--text-muted)]">
            {monthMetrics.expenseCount}{" "}
            {monthMetrics.expenseCount === 1 ? "entry" : "entries"} in{" "}
            {monthLabel}
          </p>
        </section>

        <section className="artho-card rounded-xl p-5">
          <p className="type-label text-[var(--text-muted)]">Net Cash Flow</p>
          <p
            data-testid="analytics-net-cash-flow"
            className="mt-2 type-kpi-value"
            style={{
              color: netPositive ? "var(--income-fg)" : "var(--expense-fg)",
            }}
          >
            {formatPoisha(monthMetrics.netCashFlowPoisha, { showPlus: true })}
          </p>
          <p className="mt-2.5 type-meta text-[var(--text-muted)]">
            Income minus expenses · {monthLabel}
          </p>
        </section>
      </div>

      {/* Donut + 5-Month Trend */}
      <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4">
        <SpendingDonutOverview
          slices={donutSlices}
          totalExpensePoisha={monthMetrics.expensePoisha}
          monthLabel={monthLabel}
        />

        <IncomeVsExpenseChart
          series={fiveMonthSeries}
          activeMonth={activeMonth}
          onSelectMonth={onSelectMonth}
        />
      </div>

      {/* Category Progress Bars */}
      <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4">
        <CategoryProgressList
          title="Expenses by Category"
          items={monthMetrics.expenseBreakdown}
          barColor="var(--expense-fg)"
          emptyText={`No expenses recorded in ${monthLabel}.`}
        />

        <CategoryProgressList
          title="Income by Category"
          items={monthMetrics.incomeBreakdown}
          barColor="var(--income-fg)"
          emptyText={`No income recorded in ${monthLabel}.`}
        />
      </div>
    </div>
  );
};
