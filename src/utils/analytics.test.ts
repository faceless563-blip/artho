import test from "node:test";
import assert from "node:assert/strict";
import {
  AccountRecord,
  CurrencyExchangeRecord,
  GoalHistoryEvent,
  SavingsGoalStub,
  TransactionRecord,
  TransferRecord,
} from "../types/ledger";
import {
  addMonthsClamped,
  calculateAnalyticsReport,
  filterDrilldownTransactions,
  getAvailableCurrencies,
  getSelectableAccountsForCurrency,
  resolveAnalyticsPeriodRange,
} from "./analytics";

function makeAccount(overrides: Partial<AccountRecord> = {}): AccountRecord {
  return {
    id: "acc_bdt_1",
    name: "Primary Bank",
    currency: "BDT",
    startingBalancePoisha: 500_000,
    startingBalanceMinorUnits: 500_000,
    archived: false,
    createdAtEpochMs: 1000,
    ...overrides,
  };
}

function makeTx(overrides: Partial<TransactionRecord> = {}): TransactionRecord {
  return {
    id: "tx_1",
    accountId: "acc_bdt_1",
    type: "EXPENSE",
    amountPoisha: 10_000,
    currency: "BDT",
    description: "Groceries",
    category: "Groceries",
    dateIso: "2026-03-15",
    createdAtEpochMs: 1000,
    updatedAtEpochMs: 1000,
    ...overrides,
  };
}

test("Analytics empty state produces zero totals and zero fabricated insights", () => {
  const report = calculateAnalyticsReport({
    accounts: [makeAccount()],
    transactions: [],
    filters: {
      currency: "BDT",
      accountId: "ALL",
      periodPreset: "THIS_MONTH",
      todayIso: "2026-03-20",
    },
  });

  assert.equal(report.totals.incomeMinor, 0);
  assert.equal(report.totals.expenseMinor, 0);
  assert.equal(report.totals.netCashFlowMinor, 0);
  assert.equal(report.totals.totalCount, 0);
  assert.equal(report.expenseBreakdown.length, 0);
  assert.equal(report.incomeBreakdown.length, 0);
  assert.equal(report.donutSlices.length, 0);
  assert.equal(report.insights.length, 0);
  assert.equal(report.previousComparison.hasData, false);
  assert.equal(report.previousComparison.expenseDeltaPercent, null);
});

test("Strictly excludes starting balances, transfers, currency exchanges, and goal allocations/withdrawals", () => {
  const accounts = [
    makeAccount({
      id: "acc_bdt_1",
      currency: "BDT",
      startingBalancePoisha: 10_000_000,
      startingBalanceMinorUnits: 10_000_000,
    }),
    makeAccount({
      id: "acc_bdt_2",
      name: "Cash Wallet",
      currency: "BDT",
      startingBalancePoisha: 2_500_000,
      startingBalanceMinorUnits: 2_500_000,
    }),
    makeAccount({
      id: "acc_usd_1",
      name: "USD Freelance",
      currency: "USD",
      startingBalancePoisha: 100_000,
      startingBalanceMinorUnits: 100_000,
    }),
  ];

  const transactions = [
    makeTx({ id: "t1", type: "INCOME", amountPoisha: 5_000_000, category: "Salary", dateIso: "2026-03-05" }),
    makeTx({ id: "t2", type: "EXPENSE", amountPoisha: 1_200_000, category: "Food & Dining", dateIso: "2026-03-10" }),
  ];

  const transfers: TransferRecord[] = [
    {
      id: "tr_1",
      sourceAccountId: "acc_bdt_1",
      destinationAccountId: "acc_bdt_2",
      currency: "BDT",
      amountMinorUnits: 1_500_000,
      dateIso: "2026-03-11",
      createdAtEpochMs: 1000,
    },
  ];

  const currencyExchanges: CurrencyExchangeRecord[] = [
    {
      id: "ex_1",
      sourceAccountId: "acc_bdt_1",
      destinationAccountId: "acc_usd_1",
      sourceCurrency: "BDT",
      destinationCurrency: "USD",
      sourceAmountMinorUnits: 1_220_000,
      destinationAmountMinorUnits: 10_000,
      exchangeRate: 122,
      dateIso: "2026-03-12",
      createdAtEpochMs: 1000,
    },
  ];

  const goals: SavingsGoalStub[] = [
    {
      id: "g_1",
      name: "Laptop",
      targetMinorUnits: 5_000_000,
      allocatedMinorUnits: 2_000_000,
      currency: "BDT",
      category: "Electronics",
      status: "active",
      createdAtEpochMs: 1000,
      updatedAtEpochMs: 1000,
    },
  ];

  const goalHistory: GoalHistoryEvent[] = [
    {
      id: "gh_1",
      goalId: "g_1",
      goalName: "Laptop",
      actionType: "ALLOCATED",
      amountPoisha: 2_500_000,
      timestampEpochMs: 1000,
      dateIso: "2026-03-12",
    },
    {
      id: "gh_2",
      goalId: "g_1",
      goalName: "Laptop",
      actionType: "WITHDRAWN",
      amountPoisha: 500_000,
      timestampEpochMs: 1001,
      dateIso: "2026-03-13",
    },
  ];

  const report = calculateAnalyticsReport({
    accounts,
    transactions,
    transfers,
    currencyExchanges,
    goals,
    goalHistory,
    filters: {
      currency: "BDT",
      accountId: "ALL",
      periodPreset: "THIS_MONTH",
      todayIso: "2026-03-20",
    },
  });

  assert.equal(report.totals.incomeMinor, 5_000_000);
  assert.equal(report.totals.expenseMinor, 1_200_000);
  assert.equal(report.totals.netCashFlowMinor, 3_800_000);
  assert.equal(report.totals.totalCount, 2);
});

test("Strict multi-currency isolation: never mixes or converts BDT, USD, EUR", () => {
  const accounts = [
    makeAccount({ id: "acc_bdt", currency: "BDT", name: "Dhaka Bank" }),
    makeAccount({ id: "acc_usd", currency: "USD", name: "USD Payoneer" }),
    makeAccount({ id: "acc_eur", currency: "EUR", name: "EUR Wise" }),
  ];

  const transactions = [
    makeTx({ id: "b1", accountId: "acc_bdt", currency: "BDT", type: "INCOME", amountPoisha: 1_000_000, dateIso: "2026-03-02" }),
    makeTx({ id: "u1", accountId: "acc_usd", currency: "USD", type: "INCOME", amountPoisha: 25_000, dateIso: "2026-03-03" }),
    makeTx({ id: "u2", accountId: "acc_usd", currency: "USD", type: "EXPENSE", amountPoisha: 5_000, category: "Software", dateIso: "2026-03-04" }),
    makeTx({ id: "e1", accountId: "acc_eur", currency: "EUR", type: "EXPENSE", amountPoisha: 8_000, category: "Travel", dateIso: "2026-03-05" }),
  ];

  assert.deepEqual(getAvailableCurrencies(accounts, transactions), ["BDT", "USD", "EUR"]);

  const usdReport = calculateAnalyticsReport({
    accounts,
    transactions,
    filters: {
      currency: "USD",
      accountId: "ALL",
      periodPreset: "THIS_MONTH",
      todayIso: "2026-03-20",
    },
  });

  assert.equal(usdReport.totals.incomeMinor, 25_000);
  assert.equal(usdReport.totals.expenseMinor, 5_000);
  assert.equal(usdReport.totals.netCashFlowMinor, 20_000);
  assert.equal(usdReport.totals.totalCount, 2);
  assert.equal(usdReport.accountsInCurrency.length, 1);

  const bdtReport = calculateAnalyticsReport({
    accounts,
    transactions,
    filters: {
      currency: "BDT",
      accountId: "ALL",
      periodPreset: "THIS_MONTH",
      todayIso: "2026-03-20",
    },
  });

  assert.equal(bdtReport.totals.incomeMinor, 1_000_000);
  assert.equal(bdtReport.totals.expenseMinor, 0);
});

test("Combines multiple accounts sharing currency and preserves archived accounts with historical data", () => {
  const accounts = [
    makeAccount({ id: "acc_bdt_active", name: "Main Bank", currency: "BDT", archived: false }),
    makeAccount({ id: "acc_bdt_wallet", name: "bKash", currency: "BDT", archived: false }),
    makeAccount({ id: "acc_bdt_old", name: "Closed Card", currency: "BDT", archived: true }),
    makeAccount({ id: "acc_bdt_empty_old", name: "Unused Old", currency: "BDT", archived: true }),
  ];

  const transactions = [
    makeTx({ id: "1", accountId: "acc_bdt_active", amountPoisha: 30_000, dateIso: "2026-03-05" }),
    makeTx({ id: "2", accountId: "acc_bdt_wallet", amountPoisha: 20_000, dateIso: "2026-03-06" }),
    makeTx({ id: "3", accountId: "acc_bdt_old", amountPoisha: 15_000, dateIso: "2026-03-07" }),
  ];

  const selectable = getSelectableAccountsForCurrency(accounts, transactions, "BDT");
  assert.deepEqual(
    selectable.map((a) => a.id),
    ["acc_bdt_active", "acc_bdt_wallet", "acc_bdt_old"],
  );

  const combinedReport = calculateAnalyticsReport({
    accounts,
    transactions,
    filters: {
      currency: "BDT",
      accountId: "ALL",
      periodPreset: "THIS_MONTH",
      todayIso: "2026-03-20",
    },
  });
  assert.equal(combinedReport.totals.expenseMinor, 65_000);
  assert.equal(combinedReport.accountActivity.length, 3);

  const archivedOnlyReport = calculateAnalyticsReport({
    accounts,
    transactions,
    filters: {
      currency: "BDT",
      accountId: "acc_bdt_old",
      periodPreset: "THIS_MONTH",
      todayIso: "2026-03-20",
    },
  });
  assert.equal(archivedOnlyReport.totals.expenseMinor, 15_000);
  assert.equal(archivedOnlyReport.totals.totalCount, 1);
});

test("Reporting periods resolve leap years, year transitions, weeks, and equal-length custom comparisons", () => {
  // Leap year Feb 2024 vs Jan 2024 vs Feb 2023
  const febLeap = resolveAnalyticsPeriodRange("THIS_MONTH", { todayIso: "2024-02-29" });
  assert.equal(febLeap.current.startDateIso, "2024-02-01");
  assert.equal(febLeap.current.endDateIso, "2024-02-29");
  assert.equal(febLeap.current.dayCount, 29);
  assert.equal(febLeap.previous.startDateIso, "2024-01-01");
  assert.equal(febLeap.previous.endDateIso, "2024-01-31");
  assert.equal(febLeap.yearOverYear?.startDateIso, "2023-02-01");
  assert.equal(febLeap.yearOverYear?.endDateIso, "2023-02-28");

  // Year boundary: Jan 2026 -> previous is Dec 2025
  const janTransition = resolveAnalyticsPeriodRange("THIS_MONTH", { todayIso: "2026-01-10" });
  assert.equal(janTransition.previous.startDateIso, "2025-12-01");
  assert.equal(janTransition.previous.endDateIso, "2025-12-31");

  // Week Monday..Sunday across month boundary (2026-03-01 is Sunday)
  const thisWeek = resolveAnalyticsPeriodRange("THIS_WEEK", { todayIso: "2026-03-01" });
  assert.equal(thisWeek.current.startDateIso, "2026-02-23");
  assert.equal(thisWeek.current.endDateIso, "2026-03-01");
  assert.equal(thisWeek.current.dayCount, 7);
  assert.equal(thisWeek.previous.startDateIso, "2026-02-16");
  assert.equal(thisWeek.previous.endDateIso, "2026-02-22");

  // Custom range across leap-year boundary: 2024-03-01 .. 2024-03-10 (10 days) -> 2024-02-20 .. 2024-02-29
  const customLeap = resolveAnalyticsPeriodRange("CUSTOM", {
    todayIso: "2024-03-15",
    customStartDate: "2024-03-01",
    customEndDate: "2024-03-10",
  });
  assert.equal(customLeap.isValid, true);
  assert.equal(customLeap.current.dayCount, 10);
  assert.equal(customLeap.previous.startDateIso, "2024-02-20");
  assert.equal(customLeap.previous.endDateIso, "2024-02-29");
  assert.equal(addMonthsClamped("2024-02-29", 12), "2025-02-28");

  // Invalid custom range (start > end)
  const invalidCustom = resolveAnalyticsPeriodRange("CUSTOM", {
    todayIso: "2026-03-15",
    customStartDate: "2026-03-20",
    customEndDate: "2026-03-10",
  });
  assert.equal(invalidCustom.isValid, false);
});

test("Period comparisons, zero baseline safety, category drill-down, and evidence-backed insights", () => {
  const accounts = [makeAccount()];
  const transactions = [
    // Current month (2026-03)
    makeTx({ id: "c_inc", type: "INCOME", amountPoisha: 1_000_000, category: "Salary", dateIso: "2026-03-01" }),
    makeTx({ id: "c_exp1", type: "EXPENSE", amountPoisha: 300_000, category: "Housing & Rent", dateIso: "2026-03-02" }),
    makeTx({ id: "c_exp2", type: "EXPENSE", amountPoisha: 150_000, category: "Food & Dining", dateIso: "2026-03-10" }),
    // Previous month (2026-02)
    makeTx({ id: "p_inc", type: "INCOME", amountPoisha: 1_000_000, category: "Salary", dateIso: "2026-02-01" }),
    makeTx({ id: "p_exp1", type: "EXPENSE", amountPoisha: 300_000, category: "Housing & Rent", dateIso: "2026-02-02" }),
    makeTx({ id: "p_exp2", type: "EXPENSE", amountPoisha: 100_000, category: "Food & Dining", dateIso: "2026-02-12" }),
  ];

  const report = calculateAnalyticsReport({
    accounts,
    transactions,
    filters: {
      currency: "BDT",
      accountId: "ALL",
      periodPreset: "THIS_MONTH",
      todayIso: "2026-03-25",
    },
  });

  // Totals
  assert.equal(report.totals.incomeMinor, 1_000_000);
  assert.equal(report.totals.expenseMinor, 450_000);
  assert.equal(report.totals.netCashFlowMinor, 550_000);
  assert.equal(report.totals.savingsRatePercent, 55);

  // Previous period: 400k -> 450k (+13% rounded from 12.5%)
  assert.equal(report.previousComparison.hasData, true);
  assert.equal(report.previousComparison.expenseMinor, 400_000);
  assert.equal(report.previousComparison.expenseDeltaMinor, 50_000);
  assert.equal(report.previousComparison.expenseDeltaPercent, 13);

  // YoY (2025-03) has zero data -> deltaPercent MUST be null
  assert.equal(report.yearOverYearComparison?.hasData, false);
  assert.equal(report.yearOverYearComparison?.expenseDeltaPercent, null);

  // Insights reference real data
  assert.ok(report.insights.some((i) => i.title.includes("Housing & Rent")));
  assert.ok(report.insights.some((i) => i.detail.includes("Food & Dining")));

  // Category drill-down
  const foodDrilldown = filterDrilldownTransactions(report.matchingTransactions, {
    category: "Food & Dining",
    type: "EXPENSE",
  });
  assert.deepEqual(foodDrilldown.map((t) => t.id), ["c_exp2"]);

  // Live edit recalculation verification
  const editedTransactions = transactions.filter((t) => t.id !== "c_exp2");
  const afterDeleteReport = calculateAnalyticsReport({
    accounts,
    transactions: editedTransactions,
    filters: {
      currency: "BDT",
      accountId: "ALL",
      periodPreset: "THIS_MONTH",
      todayIso: "2026-03-25",
    },
  });
  assert.equal(afterDeleteReport.totals.expenseMinor, 300_000);
  assert.equal(afterDeleteReport.previousComparison.expenseDeltaMinor, -100_000);
  assert.equal(afterDeleteReport.previousComparison.expenseDeltaPercent, -25);
});
