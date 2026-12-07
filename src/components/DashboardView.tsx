import React from "react";
import { ArrowRight, Plus, ReceiptText } from "lucide-react";
import { AppView, TransactionRecord, TransactionType } from "../types/ledger";
import {
  DonutSlice,
  LedgerTotals,
  MonthMetrics,
  MonthlySeriesPoint,
  formatMonthYearLabel,
  getGreeting,
} from "../utils/finance";
import {
  AvailableBalanceHeroCard,
  ExpenseSummaryCard,
  GoalsComingSoonCard,
  IncomeSummaryCard,
  IncomeVsExpenseChart,
  MonthStepperPill,
  QuickActionsCard,
  SpendingDonutOverview,
  TransactionRow,
} from "./DashboardCards";

interface DashboardViewProps {
  profileName: string;
  accountName: string;
  activeMonth: string;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectMonth: (ym: string) => void;
  ledgerTotals: LedgerTotals;
  monthMetrics: MonthMetrics;
  donutSlices: DonutSlice[];
  fiveMonthSeries: MonthlySeriesPoint[];
  recentTransactions: TransactionRecord[];
  onNavigate: (view: AppView) => void;
  onOpenAdd: (defaultType: TransactionType) => void;
  onEditTransaction: (tx: TransactionRecord) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  profileName,
  accountName,
  activeMonth,
  onPrevMonth,
  onNextMonth,
  onSelectMonth,
  ledgerTotals,
  monthMetrics,
  donutSlices,
  fiveMonthSeries,
  recentTransactions,
  onNavigate,
  onOpenAdd,
  onEditTransaction,
}) => {
  const monthLabel = formatMonthYearLabel(activeMonth);
  const expenseFallback = `${monthMetrics.expenseCount} total ${
    monthMetrics.expenseCount === 1 ? "entry" : "entries"
  }`;

  return (
    <div className="space-y-6">
      {/* Greeting & Month Stepper Header */}
      <div className="flex flex-col tablet:flex-row tablet:items-center justify-between gap-3">
        <div>
          <h1
            data-testid="dashboard-greeting"
            className="type-greeting text-[var(--text-primary)]"
          >
            {getGreeting(profileName)}
          </h1>
          <p className="type-label text-[var(--text-muted)] mt-1">
            {accountName} · {monthLabel}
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

      {/* ROW 1: Hero Balance + Income + Expenses */}
      <div className="grid grid-cols-2 desktop:grid-cols-[1.18fr_1fr_1fr] gap-3 tablet:gap-4">
        <div className="col-span-2 desktop:col-span-1">
          <AvailableBalanceHeroCard
            availableBalancePoisha={ledgerTotals.availableBalancePoisha}
            startingBalancePoisha={ledgerTotals.startingBalancePoisha}
            totalIncomePoisha={ledgerTotals.totalIncomePoisha}
            totalExpensePoisha={ledgerTotals.totalExpensePoisha}
            accountName={accountName}
          />
        </div>

        <IncomeSummaryCard
          label="Total Income"
          amountPoisha={monthMetrics.incomePoisha}
          momDeltaPercent={monthMetrics.incomeMomDeltaPercent}
          fallbackText="Excludes starting balance"
          testId="dashboard-income-value"
        />

        <ExpenseSummaryCard
          label="Total Expenses"
          amountPoisha={monthMetrics.expensePoisha}
          momDeltaPercent={monthMetrics.expenseMomDeltaPercent}
          fallbackText={expenseFallback}
          testId="dashboard-expense-value"
        />
      </div>

      {/* Mobile-only horizontal Quick Actions */}
      <div className="tablet:hidden">
        <QuickActionsCard
          variant="mobile-row"
          onAddIncome={() => onOpenAdd("INCOME")}
          onAddExpense={() => onOpenAdd("EXPENSE")}
        />
      </div>

      {/* ROW 2: Spending Donut + 5-Month Monthly Trend */}
      <div className="grid grid-cols-1 tablet:grid-cols-2 desktop:grid-cols-[1fr_1.05fr] gap-4">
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

      {/* ROW 3: Recent Transactions + Stacked Quick Actions & Goals Preview */}
      <div className="grid grid-cols-1 desktop:grid-cols-[1.45fr_1fr] gap-4 items-start">
        <section
          aria-label="Recent Transactions"
          className="artho-card rounded-xl p-5"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="type-section-heading text-[var(--text-primary)]">
              Recent Transactions
            </h2>

            <button
              type="button"
              onClick={() => onNavigate("transactions")}
              className="type-label inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline cursor-pointer whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-10 h-10 rounded-lg mx-auto flex items-center justify-center bg-[var(--surface-subtle)] text-[var(--text-muted)]">
                <ReceiptText className="w-5 h-5" />
              </div>
              <div className="max-w-xs mx-auto">
                <p className="type-feature-title text-[var(--text-primary)]">
                  No transactions yet
                </p>
                <p className="type-body text-[var(--text-muted)] mt-1">
                  Add an income or expense entry to track this month.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenAdd("EXPENSE")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Log First Entry</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--divider-subtle)]">
              {recentTransactions.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  transaction={tx}
                  onEdit={onEditTransaction}
                />
              ))}
            </div>
          )}
        </section>

        <div className="space-y-4">
          <div className="hidden tablet:block">
            <QuickActionsCard
              variant="column"
              onAddIncome={() => onOpenAdd("INCOME")}
              onAddExpense={() => onOpenAdd("EXPENSE")}
            />
          </div>

          <GoalsComingSoonCard />
        </div>
      </div>
    </div>
  );
};
