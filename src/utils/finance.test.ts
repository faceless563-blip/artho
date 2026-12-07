import test from "node:test";
import assert from "node:assert/strict";
import { TransactionRecord } from "../types/ledger";
import { buildLedgerCsv, getCsvExportFilename } from "./csv";
import {
  buildFiveMonthSeries,
  calculateLedgerTotals,
  calculateMomDeltaPercent,
  calculateMonthMetrics,
  collapseForDonut,
  filterTransactions,
  getGreeting,
  isValidDateIso,
  sortTransactionsNewestFirst,
  validateProfileName,
  validateTransactionInput,
} from "./finance";
import {
  CORRUPT_BACKUP_PREFIX,
  LEDGER_STORAGE_KEY_V1,
  LEDGER_STORAGE_KEY_V2,
  StorageLike,
  SubmissionGuard,
  loadLedger,
  saveLedger,
} from "./storage";

function makeMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
  };
}

function makeTx(overrides: Partial<TransactionRecord> = {}): TransactionRecord {
  return {
    id: "tx_1",
    accountId: "acc_primary_bdt",
    type: "EXPENSE",
    amountPoisha: 10000,
    currency: "BDT",
    description: "Lunch",
    category: "Food & Dining",
    dateIso: "2026-12-07",
    createdAtEpochMs: 1000,
    updatedAtEpochMs: 1000,
    ...overrides,
  };
}

test("Starting balance is excluded from Total Income and included in Available Balance", () => {
  const txs = [
    makeTx({ id: "t1", type: "INCOME", amountPoisha: 250050 }),
    makeTx({ id: "t2", type: "EXPENSE", amountPoisha: 45025 }),
  ];
  const totals = calculateLedgerTotals(500000, txs);
  assert.equal(totals.totalIncomePoisha, 250050);
  assert.equal(totals.totalExpensePoisha, 45025);
  assert.equal(totals.netCashFlowPoisha, 205025);
  assert.equal(totals.availableBalancePoisha, 705025);
});

test("MoM delta calculation handles zero previous month and positive deltas", () => {
  assert.equal(calculateMomDeltaPercent(15000, 0), null);
  assert.equal(calculateMomDeltaPercent(15000, 10000), 50);
  assert.equal(calculateMomDeltaPercent(7500, 10000), -25);
});

test("collapseForDonut sorts descending and collapses beyond top 4 into Others", () => {
  const txs = [
    makeTx({ id: "1", category: "A", amountPoisha: 10000 }),
    makeTx({ id: "2", category: "B", amountPoisha: 50000 }),
    makeTx({ id: "3", category: "C", amountPoisha: 30000 }),
    makeTx({ id: "4", category: "D", amountPoisha: 20000 }),
    makeTx({ id: "5", category: "E", amountPoisha: 40000 }),
    makeTx({ id: "6", category: "F", amountPoisha: 5000 }),
  ];
  const metrics = calculateMonthMetrics(txs, "2026-12");
  const slices = collapseForDonut(metrics.expenseBreakdown);
  assert.equal(slices.length, 5);
  assert.deepEqual(
    slices.map((s) => [s.category, s.amountPoisha]),
    [
      ["B", 50000],
      ["E", 40000],
      ["C", 30000],
      ["D", 20000],
      ["Others", 15000],
    ],
  );
});

test("buildFiveMonthSeries builds 5 chronological months anchored on YYYY-MM", () => {
  const txs = [
    makeTx({ id: "1", type: "INCOME", amountPoisha: 100000, dateIso: "2026-08-15" }),
    makeTx({ id: "2", type: "EXPENSE", amountPoisha: 25000, dateIso: "2026-10-03" }),
    makeTx({ id: "3", type: "INCOME", amountPoisha: 50000, dateIso: "2026-12-01" }),
  ];
  const series = buildFiveMonthSeries(txs, "2026-12");
  assert.deepEqual(
    series.map((p) => p.label),
    ["Aug", "Sep", "Oct", "Nov", "Dec"],
  );
  assert.equal(series[0].incomePoisha, 100000);
  assert.equal(series[2].expensePoisha, 25000);
  assert.equal(series[4].incomePoisha, 50000);
});

test("sortTransactionsNewestFirst orders by dateIso desc -> createdAtEpochMs desc -> id desc", () => {
  const a = makeTx({ id: "a", dateIso: "2026-12-06", createdAtEpochMs: 9999 });
  const b = makeTx({ id: "b", dateIso: "2026-12-07", createdAtEpochMs: 100 });
  const c = makeTx({ id: "c", dateIso: "2026-12-07", createdAtEpochMs: 200 });
  const d = makeTx({ id: "d", dateIso: "2026-12-07", createdAtEpochMs: 200 });
  const sorted = sortTransactionsNewestFirst([a, b, c, d]);
  assert.deepEqual(
    sorted.map((x) => x.id),
    ["d", "c", "b", "a"],
  );
});

test("Validation catches invalid amounts, empty fields, length limits, and invalid calendar dates", () => {
  assert.equal(isValidDateIso("2026-02-30"), false);
  assert.equal(isValidDateIso("2024-02-29"), true);
  assert.equal(isValidDateIso("2026-04-31"), false);

  const emptyErrs = validateTransactionInput({
    amountRaw: "",
    description: "   ",
    category: "",
    dateIso: "2026-02-30",
  });
  assert.equal(emptyErrs.valid, false);
  assert.equal(emptyErrs.errors.amount, "Enter an amount in BDT.");
  assert.equal(emptyErrs.errors.description, "Enter a description.");
  assert.equal(emptyErrs.errors.category, "Select or enter a category.");
  assert.equal(emptyErrs.errors.dateIso, "Use a valid YYYY-MM-DD date.");

  const zeroErr = validateTransactionInput({
    amountRaw: "0.00",
    description: "Test",
    category: "Other",
    dateIso: "2026-12-07",
  });
  assert.equal(zeroErr.valid, false);
  assert.equal(zeroErr.errors.amount, "Amount must be greater than zero.");

  const malformedErr = validateTransactionInput({
    amountRaw: "12.345",
    description: "a".repeat(121),
    category: "b".repeat(41),
    dateIso: "2026-12-07",
  });
  assert.equal(malformedErr.valid, false);
  assert.equal(
    malformedErr.errors.amount,
    "Enter a valid positive amount (up to 2 decimal places).",
  );
  assert.equal(
    malformedErr.errors.description,
    "Description must be 120 characters or fewer.",
  );
  assert.equal(
    malformedErr.errors.category,
    "Category must be 40 characters or fewer.",
  );

  assert.equal(
    validateProfileName("a".repeat(41)),
    "Name must be 40 characters or fewer.",
  );
  assert.equal(validateProfileName("Aria"), null);
});

test("getGreeting returns accurate time-of-day greeting", () => {
  assert.equal(getGreeting("Aria", new Date(2026, 11, 7, 8, 0)), "Good morning, Aria!");
  assert.equal(getGreeting("", new Date(2026, 11, 7, 14, 0)), "Good afternoon!");
  assert.equal(getGreeting("Nadia", new Date(2026, 11, 7, 20, 0)), "Good evening, Nadia!");
});

test("filterTransactions supports combined query, type, and date presets", () => {
  const txs = [
    makeTx({ id: "1", type: "INCOME", description: "Monthly Salary", category: "Salary", dateIso: "2026-12-01" }),
    makeTx({ id: "2", type: "EXPENSE", description: "Coffee & Lunch", category: "Food & Dining", dateIso: "2026-12-05" }),
    makeTx({ id: "3", type: "EXPENSE", description: "Old Groceries", category: "Groceries", dateIso: "2026-10-15" }),
  ];

  const byTypeAndQuery = filterTransactions(txs, {
    query: "coffee",
    type: "EXPENSE",
    datePreset: "ALL",
  });
  assert.deepEqual(
    byTypeAndQuery.map((t) => t.id),
    ["2"],
  );

  const byCustomRange = filterTransactions(txs, {
    query: "",
    type: "ALL",
    datePreset: "CUSTOM",
    customStartDate: "2026-12-01",
    customEndDate: "2026-12-04",
  });
  assert.deepEqual(
    byCustomRange.map((t) => t.id),
    ["1"],
  );
});

test("RFC 4180 CSV export includes starting balance row and escapes commas/quotes", () => {
  const txs = [
    makeTx({
      id: "tx_csv",
      type: "EXPENSE",
      category: "Food & Dining",
      description: 'Tea, "Biscuits" & Snacks',
      amountPoisha: 12550,
      dateIso: "2026-12-07",
    }),
  ];
  const csv = buildLedgerCsv(500000, txs);
  const lines = csv.split("\r\n");
  assert.equal(
    lines[0],
    "record_type,id,date,type,category,description,amount_bdt,amount_poisha,currency",
  );
  assert.equal(
    lines[1],
    "STARTING_BALANCE,starting_balance,,STARTING_BALANCE,,Opening starting balance,5000,500000,BDT",
  );
  assert.equal(
    lines[2],
    'TRANSACTION,tx_csv,2026-12-07,EXPENSE,Food & Dining,"Tea, ""Biscuits"" & Snacks",125.50,12550,BDT',
  );
  assert.equal(getCsvExportFilename("2026-12-07"), "artho-transactions-2026-12-07.csv");
});

test("Storage handles persistence, v1 migration, corrupt backup recovery, and idempotency tokens", () => {
  const mem = makeMemoryStorage();

  // v1 migration
  mem.setItem(
    LEDGER_STORAGE_KEY_V1,
    JSON.stringify({
      profileName: "Tariq",
      startingBalancePoisha: 100000,
      transactions: [makeTx({ id: "v1_tx", amountPoisha: 25000 })],
    }),
  );
  const migratedRes = loadLedger(mem, 1700000000000);
  assert.equal(migratedRes.migratedFromV1, true);
  assert.equal(migratedRes.ledger.schemaVersion, 2);
  assert.equal(migratedRes.ledger.profileName, "Tariq");
  assert.equal(migratedRes.ledger.accounts[0].startingBalancePoisha, 100000);
  assert.equal(migratedRes.ledger.transactions.length, 1);

  // corrupt recovery
  mem.setItem(LEDGER_STORAGE_KEY_V2, "{broken_json");
  const corruptRes = loadLedger(mem, 1700000001234);
  assert.equal(corruptRes.recoveredFromCorrupt, true);
  assert.equal(corruptRes.backupKey, `${CORRUPT_BACKUP_PREFIX}1700000001234`);
  assert.equal(mem.getItem(corruptRes.backupKey!), "{broken_json");
  assert.equal(corruptRes.ledger.transactions.length, 0);

  // save & reload
  saveLedger(mem, {
    ...corruptRes.ledger,
    hasCompletedSetup: true,
    profileName: "Nadia",
  });
  const reloaded = loadLedger(mem, 1700000002000);
  assert.equal(reloaded.recoveredFromCorrupt, false);
  assert.equal(reloaded.ledger.profileName, "Nadia");

  // submission token idempotency
  const guard = new SubmissionGuard();
  assert.equal(guard.claim("tok-1"), true);
  assert.equal(guard.claim("tok-1"), false);
  assert.equal(guard.claim("tok-2"), true);
});
