import {
  AccountRecord,
  CurrencyCode,
  CurrencyExchangeRecord,
  DONUT_PALETTE,
  GoalHistoryEvent,
  SavingsGoalStub,
  SUPPORTED_CURRENCIES,
  TransactionRecord,
  TransactionType,
  TransferRecord,
} from "../types/ledger";
import {
  daysInMonth,
  formatDisplayDate,
  formatMonthYearLabel,
  formatShortMonthLabel,
  getTodayDateIso,
  isValidDateIso,
  shiftYearMonth,
  sortTransactionsNewestFirst,
} from "./finance";
import { formatMultiCurrencyMinor } from "./money";

export type AnalyticsPeriodPreset =
  | "THIS_WEEK"
  | "THIS_MONTH"
  | "PREVIOUS_MONTH"
  | "LAST_3_MONTHS"
  | "LAST_6_MONTHS"
  | "THIS_YEAR"
  | "PREVIOUS_YEAR"
  | "CUSTOM";

export interface AnalyticsDateRange {
  startDateIso: string;
  endDateIso: string;
  label: string;
  dayCount: number;
}

export interface AnalyticsPeriodResolution {
  preset: AnalyticsPeriodPreset;
  current: AnalyticsDateRange;
  previous: AnalyticsDateRange;
  yearOverYear: AnalyticsDateRange | null;
  isValid: boolean;
  validationError?: string;
}

export interface AnalyticsFilterState {
  currency: CurrencyCode;
  accountId: string; // "ALL" or specific accountId
  periodPreset: AnalyticsPeriodPreset;
  customStartDate?: string;
  customEndDate?: string;
  todayIso?: string;
}

export interface AnalyticsCategoryStat {
  category: string;
  amountMinor: number;
  count: number;
  percent: number;
  color: string;
  previousAmountMinor: number;
  deltaMinor: number;
  deltaPercent: number | null;
}

export interface AnalyticsTrendBucket {
  key: string;
  label: string;
  shortLabel: string;
  startDateIso: string;
  endDateIso: string;
  incomeMinor: number;
  expenseMinor: number;
  netMinor: number;
  transactionCount: number;
}

export interface AnalyticsComparisonSummary {
  label: string;
  range: AnalyticsDateRange;
  hasData: boolean;
  incomeMinor: number;
  expenseMinor: number;
  netCashFlowMinor: number;
  transactionCount: number;
  incomeDeltaMinor: number;
  incomeDeltaPercent: number | null;
  expenseDeltaMinor: number;
  expenseDeltaPercent: number | null;
  netDeltaMinor: number;
}

export interface AnalyticsAccountStat {
  accountId: string;
  accountName: string;
  currency: CurrencyCode;
  archived: boolean;
  incomeMinor: number;
  expenseMinor: number;
  netCashFlowMinor: number;
  transactionCount: number;
}

export interface AnalyticsCategoryMover {
  category: string;
  currentMinor: number;
  previousMinor: number;
  deltaMinor: number;
  deltaPercent: number | null;
}

export interface AnalyticsInsight {
  id: string;
  title: string;
  detail: string;
  tone: "positive" | "negative" | "neutral";
  categoryFilter?: string;
  typeFilter?: TransactionType;
}

export interface AnalyticsReport {
  currency: CurrencyCode;
  accountId: string;
  period: AnalyticsPeriodResolution;
  accountsInCurrency: AccountRecord[];
  totals: {
    incomeMinor: number;
    expenseMinor: number;
    netCashFlowMinor: number;
    incomeCount: number;
    expenseCount: number;
    totalCount: number;
    savingsRatePercent: number | null;
    avgDailyExpenseMinor: number;
  };
  expenseBreakdown: AnalyticsCategoryStat[];
  incomeBreakdown: AnalyticsCategoryStat[];
  donutSlices: Array<{
    category: string;
    amountMinor: number;
    percent: number;
    color: string;
  }>;
  trendBuckets: AnalyticsTrendBucket[];
  previousComparison: AnalyticsComparisonSummary;
  yearOverYearComparison: AnalyticsComparisonSummary | null;
  categoryMovers: AnalyticsCategoryMover[];
  accountActivity: AnalyticsAccountStat[];
  insights: AnalyticsInsight[];
  matchingTransactions: TransactionRecord[];
}

/* -------------------------------------------------------------------------- */
/*  Pure Gregorian Calendar Arithmetic (Timezone-Safe YYYY-MM-DD)             */
/* -------------------------------------------------------------------------- */

export function parseDateIsoParts(
  dateIso: string,
): { year: number; month: number; day: number } | null {
  if (!isValidDateIso(dateIso)) return null;
  return {
    year: Number(dateIso.slice(0, 4)),
    month: Number(dateIso.slice(5, 7)),
    day: Number(dateIso.slice(8, 10)),
  };
}

export function formatDateIsoParts(
  year: number,
  month: number,
  day: number,
): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Howard Hinnant civil-to-days algorithm (epoch 1970-01-01 = day 0).
 * Completely immune to JS Date local timezone & DST shifts.
 */
export function dateIsoToEpochDay(dateIso: string): number {
  const parts = parseDateIsoParts(dateIso);
  if (!parts) return 0;
  let y = parts.year;
  const m = parts.month;
  const d = parts.day;
  y -= m <= 2 ? 1 : 0;
  const era = Math.floor((y >= 0 ? y : y - 399) / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

export function epochDayToDateIso(z: number): string {
  const shifted = z + 719468;
  const era = Math.floor((shifted >= 0 ? shifted : shifted - 146096) / 146097);
  const doe = shifted - era * 146097;
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) /
      365,
  );
  let y = yoe + era * 400;
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp + (mp < 10 ? 3 : -9);
  y += m <= 2 ? 1 : 0;
  return formatDateIsoParts(y, m, d);
}

export function addDaysIso(dateIso: string, deltaDays: number): string {
  return epochDayToDateIso(dateIsoToEpochDay(dateIso) + deltaDays);
}

/**
 * Returns ISO weekday: 1 = Monday .. 7 = Sunday.
 * 1970-01-01 (day 0) was Thursday (4).
 */
export function getIsoWeekday(dateIso: string): number {
  const day = dateIsoToEpochDay(dateIso);
  return ((((day + 3) % 7) + 7) % 7) + 1;
}

export function addMonthsClamped(dateIso: string, deltaMonths: number): string {
  const parts = parseDateIsoParts(dateIso);
  if (!parts) return dateIso;
  const targetYm = shiftYearMonth(dateIso.slice(0, 7), deltaMonths);
  const targetYear = Number(targetYm.slice(0, 4));
  const targetMonth = Number(targetYm.slice(5, 7));
  const maxDay = daysInMonth(targetYear, targetMonth);
  const clampedDay = Math.min(parts.day, maxDay);
  return formatDateIsoParts(targetYear, targetMonth, clampedDay);
}

export function getMonthRange(yearMonth: string, label?: string): AnalyticsDateRange {
  const year = Number(yearMonth.slice(0, 4));
  const month = Number(yearMonth.slice(5, 7));
  const maxDay = daysInMonth(year, month);
  return {
    startDateIso: `${yearMonth}-01`,
    endDateIso: `${yearMonth}-${String(maxDay).padStart(2, "0")}`,
    label: label ?? formatMonthYearLabel(yearMonth),
    dayCount: maxDay,
  };
}

export function buildRangeInfo(
  startDateIso: string,
  endDateIso: string,
  label: string,
): AnalyticsDateRange {
  const dayCount = Math.max(
    1,
    dateIsoToEpochDay(endDateIso) - dateIsoToEpochDay(startDateIso) + 1,
  );
  return { startDateIso, endDateIso, label, dayCount };
}

/* -------------------------------------------------------------------------- */
/*  Reporting Period & Comparison Resolution                                  */
/* -------------------------------------------------------------------------- */

export function resolveAnalyticsPeriodRange(
  preset: AnalyticsPeriodPreset,
  options?: {
    todayIso?: string;
    customStartDate?: string;
    customEndDate?: string;
  },
): AnalyticsPeriodResolution {
  const todayIso =
    options?.todayIso && isValidDateIso(options.todayIso)
      ? options.todayIso
      : getTodayDateIso();
  const currentYm = todayIso.slice(0, 7);
  const currentYear = Number(todayIso.slice(0, 4));

  if (preset === "THIS_WEEK") {
    const weekday = getIsoWeekday(todayIso);
    const weekStart = addDaysIso(todayIso, -(weekday - 1));
    const weekEnd = addDaysIso(weekStart, 6);
    const prevStart = addDaysIso(weekStart, -7);
    const prevEnd = addDaysIso(weekStart, -1);
    return {
      preset,
      isValid: true,
      current: buildRangeInfo(
        weekStart,
        weekEnd,
        `This week (${formatDisplayDate(weekStart)} – ${formatDisplayDate(weekEnd)})`,
      ),
      previous: buildRangeInfo(
        prevStart,
        prevEnd,
        `Last week (${formatDisplayDate(prevStart)} – ${formatDisplayDate(prevEnd)})`,
      ),
      yearOverYear: null,
    };
  }

  if (preset === "THIS_MONTH") {
    const prevYm = shiftYearMonth(currentYm, -1);
    const yoyYm = shiftYearMonth(currentYm, -12);
    return {
      preset,
      isValid: true,
      current: getMonthRange(currentYm),
      previous: getMonthRange(prevYm),
      yearOverYear: getMonthRange(yoyYm),
    };
  }

  if (preset === "PREVIOUS_MONTH") {
    const targetYm = shiftYearMonth(currentYm, -1);
    const prevYm = shiftYearMonth(targetYm, -1);
    const yoyYm = shiftYearMonth(targetYm, -12);
    return {
      preset,
      isValid: true,
      current: getMonthRange(targetYm),
      previous: getMonthRange(prevYm),
      yearOverYear: getMonthRange(yoyYm),
    };
  }

  if (preset === "LAST_3_MONTHS") {
    const curStartYm = shiftYearMonth(currentYm, -2);
    const prevStartYm = shiftYearMonth(currentYm, -5);
    const prevEndYm = shiftYearMonth(currentYm, -3);
    const yoyStartYm = shiftYearMonth(curStartYm, -12);
    const yoyEndYm = shiftYearMonth(currentYm, -12);

    const curStart = `${curStartYm}-01`;
    const curEnd = getMonthRange(currentYm).endDateIso;
    const prevStart = `${prevStartYm}-01`;
    const prevEnd = getMonthRange(prevEndYm).endDateIso;
    const yoyStart = `${yoyStartYm}-01`;
    const yoyEnd = getMonthRange(yoyEndYm).endDateIso;

    return {
      preset,
      isValid: true,
      current: buildRangeInfo(
        curStart,
        curEnd,
        `${formatShortMonthLabel(curStartYm)} – ${formatMonthYearLabel(currentYm)}`,
      ),
      previous: buildRangeInfo(
        prevStart,
        prevEnd,
        `${formatShortMonthLabel(prevStartYm)} – ${formatMonthYearLabel(prevEndYm)}`,
      ),
      yearOverYear: buildRangeInfo(
        yoyStart,
        yoyEnd,
        `${formatShortMonthLabel(yoyStartYm)} – ${formatMonthYearLabel(yoyEndYm)}`,
      ),
    };
  }

  if (preset === "LAST_6_MONTHS") {
    const curStartYm = shiftYearMonth(currentYm, -5);
    const prevStartYm = shiftYearMonth(currentYm, -11);
    const prevEndYm = shiftYearMonth(currentYm, -6);
    const yoyStartYm = shiftYearMonth(curStartYm, -12);
    const yoyEndYm = shiftYearMonth(currentYm, -12);

    const curStart = `${curStartYm}-01`;
    const curEnd = getMonthRange(currentYm).endDateIso;
    const prevStart = `${prevStartYm}-01`;
    const prevEnd = getMonthRange(prevEndYm).endDateIso;
    const yoyStart = `${yoyStartYm}-01`;
    const yoyEnd = getMonthRange(yoyEndYm).endDateIso;

    return {
      preset,
      isValid: true,
      current: buildRangeInfo(
        curStart,
        curEnd,
        `${formatShortMonthLabel(curStartYm)} – ${formatMonthYearLabel(currentYm)}`,
      ),
      previous: buildRangeInfo(
        prevStart,
        prevEnd,
        `${formatShortMonthLabel(prevStartYm)} – ${formatMonthYearLabel(prevEndYm)}`,
      ),
      yearOverYear: buildRangeInfo(
        yoyStart,
        yoyEnd,
        `${formatShortMonthLabel(yoyStartYm)} – ${formatMonthYearLabel(yoyEndYm)}`,
      ),
    };
  }

  if (preset === "THIS_YEAR") {
    const prevYear = currentYear - 1;
    return {
      preset,
      isValid: true,
      current: buildRangeInfo(`${currentYear}-01-01`, `${currentYear}-12-31`, String(currentYear)),
      previous: buildRangeInfo(`${prevYear}-01-01`, `${prevYear}-12-31`, String(prevYear)),
      yearOverYear: null,
    };
  }

  if (preset === "PREVIOUS_YEAR") {
    const targetYear = currentYear - 1;
    const prevYear = targetYear - 1;
    return {
      preset,
      isValid: true,
      current: buildRangeInfo(`${targetYear}-01-01`, `${targetYear}-12-31`, String(targetYear)),
      previous: buildRangeInfo(`${prevYear}-01-01`, `${prevYear}-12-31`, String(prevYear)),
      yearOverYear: null,
    };
  }

  // CUSTOM range
  const defaultStart = `${currentYm}-01`;
  const defaultEnd = todayIso;
  const rawStart = options?.customStartDate?.trim() || defaultStart;
  const rawEnd = options?.customEndDate?.trim() || defaultEnd;

  if (!isValidDateIso(rawStart) || !isValidDateIso(rawEnd)) {
    const fallbackRange = getMonthRange(currentYm);
    const prevYm = shiftYearMonth(currentYm, -1);
    return {
      preset,
      isValid: false,
      validationError: "Enter valid start and end dates (YYYY-MM-DD).",
      current: fallbackRange,
      previous: getMonthRange(prevYm),
      yearOverYear: null,
    };
  }

  if (rawStart > rawEnd) {
    const fallbackRange = buildRangeInfo(rawEnd, rawStart, `${formatDisplayDate(rawEnd)} – ${formatDisplayDate(rawStart)}`);
    const prevEnd = addDaysIso(rawEnd, -1);
    const prevStart = addDaysIso(prevEnd, -(fallbackRange.dayCount - 1));
    return {
      preset,
      isValid: false,
      validationError: "Start date must be on or before end date.",
      current: fallbackRange,
      previous: buildRangeInfo(prevStart, prevEnd, "Prior period"),
      yearOverYear: null,
    };
  }

  const currentRange = buildRangeInfo(
    rawStart,
    rawEnd,
    `${formatDisplayDate(rawStart)} – ${formatDisplayDate(rawEnd)}`,
  );
  const prevEnd = addDaysIso(rawStart, -1);
  const prevStart = addDaysIso(prevEnd, -(currentRange.dayCount - 1));
  const yoyStart = addMonthsClamped(rawStart, -12);
  const yoyEnd = addMonthsClamped(rawEnd, -12);

  return {
    preset,
    isValid: true,
    current: currentRange,
    previous: buildRangeInfo(
      prevStart,
      prevEnd,
      `${formatDisplayDate(prevStart)} – ${formatDisplayDate(prevEnd)}`,
    ),
    yearOverYear: buildRangeInfo(
      yoyStart,
      yoyEnd,
      `${formatDisplayDate(yoyStart)} – ${formatDisplayDate(yoyEnd)}`,
    ),
  };
}

/* -------------------------------------------------------------------------- */
/*  Currency & Account Helpers (Strict Single-Currency Separation)            */
/* -------------------------------------------------------------------------- */

export function getAvailableCurrencies(
  accounts: readonly AccountRecord[],
  transactions: readonly TransactionRecord[],
): CurrencyCode[] {
  const present = new Set<CurrencyCode>();
  for (const acc of accounts) {
    present.add(acc.currency);
  }
  for (const tx of transactions) {
    present.add(tx.currency);
  }
  if (present.size === 0) {
    return ["BDT"];
  }
  return SUPPORTED_CURRENCIES.filter((c) => present.has(c));
}

export function getAccountsForCurrency(
  accounts: readonly AccountRecord[],
  currency: CurrencyCode,
): AccountRecord[] {
  return accounts.filter((a) => a.currency === currency);
}

export function getSelectableAccountsForCurrency(
  accounts: readonly AccountRecord[],
  transactions: readonly TransactionRecord[],
  currency: CurrencyCode,
): AccountRecord[] {
  const accountsWithHistory = new Set(
    transactions
      .filter((tx) => tx.currency === currency)
      .map((tx) => tx.accountId),
  );
  return accounts.filter(
    (a) =>
      a.currency === currency &&
      (!a.archived || accountsWithHistory.has(a.id)),
  );
}

/**
 * Normalizes transactions so currency always respects the source account if found.
 * Strictly ignores any non-transaction records (transfers, currency exchanges, goals, starting balances).
 */
export function resolveScopedTransactions(
  transactions: readonly TransactionRecord[],
  accounts: readonly AccountRecord[],
  currency: CurrencyCode,
  accountId: string = "ALL",
): TransactionRecord[] {
  const accountMap = new Map<string, AccountRecord>();
  for (const acc of accounts) {
    accountMap.set(acc.id, acc);
  }

  return transactions.filter((tx) => {
    if (tx.type !== "INCOME" && tx.type !== "EXPENSE") return false;
    if (!Number.isInteger(tx.amountPoisha) || tx.amountPoisha <= 0) return false;
    if (!isValidDateIso(tx.dateIso)) return false;

    const txCurrency = accountMap.get(tx.accountId)?.currency ?? tx.currency;
    if (txCurrency !== currency) return false;

    if (accountId !== "ALL" && tx.accountId !== accountId) {
      return false;
    }
    return true;
  });
}

function inDateRange(tx: TransactionRecord, range: AnalyticsDateRange): boolean {
  return tx.dateIso >= range.startDateIso && tx.dateIso <= range.endDateIso;
}

export function calculateSafePercentDelta(
  currentMinor: number,
  previousMinor: number,
  previousHasData: boolean,
): number | null {
  if (!previousHasData || previousMinor <= 0) return null;
  return Math.round(((currentMinor - previousMinor) / previousMinor) * 100);
}

/* -------------------------------------------------------------------------- */
/*  Trend Bucket Generation                                                   */
/* -------------------------------------------------------------------------- */

function buildTrendBuckets(
  periodTxs: readonly TransactionRecord[],
  preset: AnalyticsPeriodPreset,
  range: AnalyticsDateRange,
): AnalyticsTrendBucket[] {
  const buckets: Array<{
    key: string;
    label: string;
    shortLabel: string;
    startDateIso: string;
    endDateIso: string;
  }> = [];

  const weekdayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  if (preset === "THIS_WEEK") {
    for (let i = 0; i < 7; i++) {
      const dateIso = addDaysIso(range.startDateIso, i);
      buckets.push({
        key: dateIso,
        label: formatDisplayDate(dateIso),
        shortLabel: weekdayNames[i] ?? dateIso.slice(8),
        startDateIso: dateIso,
        endDateIso: dateIso,
      });
    }
  } else if (preset === "THIS_MONTH" || preset === "PREVIOUS_MONTH") {
    const ym = range.startDateIso.slice(0, 7);
    const totalDays = range.dayCount;
    const windows: Array<[number, number, string]> = [
      [1, 7, "1–7"],
      [8, 14, "8–14"],
      [15, 21, "15–21"],
      [22, totalDays, `22–${totalDays}`],
    ];
    for (const [startDay, endDay, shortLabel] of windows) {
      const s = `${ym}-${String(startDay).padStart(2, "0")}`;
      const e = `${ym}-${String(endDay).padStart(2, "0")}`;
      buckets.push({
        key: `${ym}_w_${startDay}`,
        label: `${formatShortMonthLabel(ym)} ${shortLabel}`,
        shortLabel: `${formatShortMonthLabel(ym)} ${shortLabel}`,
        startDateIso: s,
        endDateIso: e,
      });
    }
  } else if (
    preset === "LAST_3_MONTHS" ||
    preset === "LAST_6_MONTHS" ||
    preset === "THIS_YEAR" ||
    preset === "PREVIOUS_YEAR"
  ) {
    let cursorYm = range.startDateIso.slice(0, 7);
    const endYm = range.endDateIso.slice(0, 7);
    let safety = 0;
    while (cursorYm <= endYm && safety < 24) {
      const mr = getMonthRange(cursorYm);
      buckets.push({
        key: cursorYm,
        label: mr.label,
        shortLabel: formatShortMonthLabel(cursorYm),
        startDateIso: mr.startDateIso,
        endDateIso: mr.endDateIso,
      });
      cursorYm = shiftYearMonth(cursorYm, 1);
      safety++;
    }
  } else {
    // CUSTOM range: adaptive granularity
    if (range.dayCount <= 14) {
      for (let i = 0; i < range.dayCount; i++) {
        const d = addDaysIso(range.startDateIso, i);
        buckets.push({
          key: d,
          label: formatDisplayDate(d),
          shortLabel: `${Number(d.slice(8, 10))} ${formatShortMonthLabel(d.slice(0, 7))}`,
          startDateIso: d,
          endDateIso: d,
        });
      }
    } else if (range.dayCount <= 90) {
      let cursor = range.startDateIso;
      let idx = 1;
      while (cursor <= range.endDateIso && idx <= 20) {
        const candidateEnd = addDaysIso(cursor, 6);
        const bucketEnd =
          candidateEnd <= range.endDateIso ? candidateEnd : range.endDateIso;
        buckets.push({
          key: `${cursor}_${bucketEnd}`,
          label: `${formatDisplayDate(cursor)} – ${formatDisplayDate(bucketEnd)}`,
          shortLabel: `Wk ${idx}`,
          startDateIso: cursor,
          endDateIso: bucketEnd,
        });
        cursor = addDaysIso(bucketEnd, 1);
        idx++;
      }
    } else {
      let cursorYm = range.startDateIso.slice(0, 7);
      const endYm = range.endDateIso.slice(0, 7);
      let safety = 0;
      while (cursorYm <= endYm && safety < 36) {
        const mr = getMonthRange(cursorYm);
        const startIso =
          mr.startDateIso < range.startDateIso ? range.startDateIso : mr.startDateIso;
        const endIso =
          mr.endDateIso > range.endDateIso ? range.endDateIso : mr.endDateIso;
        buckets.push({
          key: cursorYm,
          label: mr.label,
          shortLabel: formatShortMonthLabel(cursorYm),
          startDateIso: startIso,
          endDateIso: endIso,
        });
        cursorYm = shiftYearMonth(cursorYm, 1);
        safety++;
      }
    }
  }

  return buckets.map((b) => {
    let incomeMinor = 0;
    let expenseMinor = 0;
    let transactionCount = 0;
    for (const tx of periodTxs) {
      if (tx.dateIso >= b.startDateIso && tx.dateIso <= b.endDateIso) {
        transactionCount += 1;
        if (tx.type === "INCOME") {
          incomeMinor += tx.amountPoisha;
        } else {
          expenseMinor += tx.amountPoisha;
        }
      }
    }
    return {
      ...b,
      incomeMinor,
      expenseMinor,
      netMinor: incomeMinor - expenseMinor,
      transactionCount,
    };
  });
}

/* -------------------------------------------------------------------------- */
/*  Category & Comparison Computations                                        */
/* -------------------------------------------------------------------------- */

function buildCategoryMap(
  txs: readonly TransactionRecord[],
): Map<string, { amountMinor: number; count: number }> {
  const map = new Map<string, { amountMinor: number; count: number }>();
  for (const tx of txs) {
    const prev = map.get(tx.category);
    if (prev) {
      prev.amountMinor += tx.amountPoisha;
      prev.count += 1;
    } else {
      map.set(tx.category, { amountMinor: tx.amountPoisha, count: 1 });
    }
  }
  return map;
}

function buildCategoryStats(
  currentTxs: readonly TransactionRecord[],
  previousTxs: readonly TransactionRecord[],
  totalMinor: number,
  previousHasData: boolean,
): AnalyticsCategoryStat[] {
  const curMap = buildCategoryMap(currentTxs);
  const prevMap = buildCategoryMap(previousTxs);

  const rows = Array.from(curMap.entries()).map(([category, stats]) => {
    const prevMinor = prevMap.get(category)?.amountMinor ?? 0;
    return {
      category,
      amountMinor: stats.amountMinor,
      count: stats.count,
      percent: totalMinor > 0 ? Math.round((stats.amountMinor / totalMinor) * 100) : 0,
      color: DONUT_PALETTE[0],
      previousAmountMinor: prevMinor,
      deltaMinor: stats.amountMinor - prevMinor,
      deltaPercent: calculateSafePercentDelta(
        stats.amountMinor,
        prevMinor,
        previousHasData,
      ),
    };
  });

  rows.sort((a, b) => {
    if (b.amountMinor !== a.amountMinor) return b.amountMinor - a.amountMinor;
    return a.category.localeCompare(b.category);
  });

  return rows.map((row, idx) => ({
    ...row,
    color: DONUT_PALETTE[Math.min(idx, DONUT_PALETTE.length - 1)],
  }));
}

function buildComparisonSummary(
  label: string,
  range: AnalyticsDateRange,
  currentIncomeMinor: number,
  currentExpenseMinor: number,
  currentNetMinor: number,
  compTxs: readonly TransactionRecord[],
): AnalyticsComparisonSummary {
  let incomeMinor = 0;
  let expenseMinor = 0;
  for (const tx of compTxs) {
    if (tx.type === "INCOME") {
      incomeMinor += tx.amountPoisha;
    } else {
      expenseMinor += tx.amountPoisha;
    }
  }
  const hasData = compTxs.length > 0;
  const netCashFlowMinor = incomeMinor - expenseMinor;

  return {
    label,
    range,
    hasData,
    incomeMinor,
    expenseMinor,
    netCashFlowMinor,
    transactionCount: compTxs.length,
    incomeDeltaMinor: currentIncomeMinor - incomeMinor,
    incomeDeltaPercent: calculateSafePercentDelta(
      currentIncomeMinor,
      incomeMinor,
      hasData,
    ),
    expenseDeltaMinor: currentExpenseMinor - expenseMinor,
    expenseDeltaPercent: calculateSafePercentDelta(
      currentExpenseMinor,
      expenseMinor,
      hasData,
    ),
    netDeltaMinor: currentNetMinor - netCashFlowMinor,
  };
}

function buildDonutSlices(
  breakdown: readonly AnalyticsCategoryStat[],
): Array<{ category: string; amountMinor: number; percent: number; color: string }> {
  const positive = breakdown.filter((b) => b.amountMinor > 0);
  if (positive.length === 0) return [];

  const total = positive.reduce((s, item) => s + item.amountMinor, 0);
  if (positive.length <= 4) {
    return positive.map((item, idx) => ({
      category: item.category,
      amountMinor: item.amountMinor,
      percent: total > 0 ? Math.round((item.amountMinor / total) * 100) : 0,
      color: DONUT_PALETTE[idx] ?? DONUT_PALETTE[4],
    }));
  }

  const top4 = positive.slice(0, 4);
  const restAmount = positive
    .slice(4)
    .reduce((sum, item) => sum + item.amountMinor, 0);

  return [
    ...top4.map((item, idx) => ({
      category: item.category,
      amountMinor: item.amountMinor,
      percent: total > 0 ? Math.round((item.amountMinor / total) * 100) : 0,
      color: DONUT_PALETTE[idx],
    })),
    {
      category: "Others",
      amountMinor: restAmount,
      percent: total > 0 ? Math.round((restAmount / total) * 100) : 0,
      color: DONUT_PALETTE[4],
    },
  ];
}

/* -------------------------------------------------------------------------- */
/*  Deterministic Evidence-Backed Financial Insights                          */
/* -------------------------------------------------------------------------- */

function generateDeterministicInsights(params: {
  currency: CurrencyCode;
  incomeMinor: number;
  expenseMinor: number;
  netCashFlowMinor: number;
  incomeCount: number;
  expenseCount: number;
  savingsRatePercent: number | null;
  expenseBreakdown: readonly AnalyticsCategoryStat[];
  incomeBreakdown: readonly AnalyticsCategoryStat[];
  previousComparison: AnalyticsComparisonSummary;
  categoryMovers: readonly AnalyticsCategoryMover[];
  periodLabel: string;
}): AnalyticsInsight[] {
  const {
    currency,
    incomeMinor,
    expenseMinor,
    netCashFlowMinor,
    incomeCount,
    expenseCount,
    savingsRatePercent,
    expenseBreakdown,
    incomeBreakdown,
    previousComparison,
    categoryMovers,
    periodLabel,
  } = params;

  if (incomeCount === 0 && expenseCount === 0) {
    return [];
  }

  const insights: AnalyticsInsight[] = [];
  const fmt = (amt: number, showPlus?: boolean) =>
    formatMultiCurrencyMinor(amt, currency, { showPlus });

  // 1. Highest spending category
  if (expenseBreakdown.length > 0 && expenseMinor > 0) {
    const top = expenseBreakdown[0];
    insights.push({
      id: "top-expense-category",
      title: `Top spending category: ${top.category}`,
      detail: `${top.category} accounted for ${top.percent}% of ${currency} expenses (${fmt(top.amountMinor)} across ${top.count} ${top.count === 1 ? "entry" : "entries"}).`,
      tone: "neutral",
      categoryFilter: top.category,
      typeFilter: "EXPENSE",
    });
  }

  // 2. Period-over-period spending trend
  if (previousComparison.hasData && (expenseMinor > 0 || previousComparison.expenseMinor > 0)) {
    const delta = previousComparison.expenseDeltaMinor;
    const pct = previousComparison.expenseDeltaPercent;
    if (delta > 0) {
      const pctText = pct !== null ? `${pct}% (` : "";
      const pctClose = pct !== null ? ")" : "";
      insights.push({
        id: "period-expense-change",
        title: "Spending increased vs prior period",
        detail: `${currency} expenses rose ${pctText}+${fmt(delta)}${pctClose} compared to ${previousComparison.range.label} (${fmt(previousComparison.expenseMinor)}).`,
        tone: "negative",
        typeFilter: "EXPENSE",
      });
    } else if (delta < 0) {
      const pctText = pct !== null ? `${Math.abs(pct)}% (` : "";
      const pctClose = pct !== null ? ")" : "";
      insights.push({
        id: "period-expense-change",
        title: "Spending decreased vs prior period",
        detail: `${currency} expenses dropped ${pctText}${fmt(Math.abs(delta))}${pctClose} compared to ${previousComparison.range.label} (${fmt(previousComparison.expenseMinor)}).`,
        tone: "positive",
        typeFilter: "EXPENSE",
      });
    } else {
      insights.push({
        id: "period-expense-change",
        title: "Spending matched prior period",
        detail: `${currency} expenses remained unchanged at ${fmt(expenseMinor)} compared to ${previousComparison.range.label}.`,
        tone: "neutral",
      });
    }
  }

  // 3. Net cash flow observation
  if (incomeMinor > 0 && netCashFlowMinor >= 0) {
    const rateNote =
      savingsRatePercent !== null
        ? ` (${savingsRatePercent}% of period income retained)`
        : "";
    insights.push({
      id: "net-cash-flow",
      title: "Positive net cash flow",
      detail: `Income exceeded expenses by ${fmt(netCashFlowMinor)} during ${periodLabel}${rateNote}.`,
      tone: "positive",
    });
  } else if (netCashFlowMinor < 0) {
    insights.push({
      id: "net-cash-flow",
      title: "Expenses exceeded income",
      detail: `Net cash flow was ${fmt(netCashFlowMinor)} during ${periodLabel} (${fmt(expenseMinor)} spent vs ${fmt(incomeMinor)} earned).`,
      tone: "negative",
    });
  }

  // 4. Notable category mover vs prior period
  if (previousComparison.hasData && categoryMovers.length > 0) {
    const biggestIncrease = categoryMovers.find((m) => m.deltaMinor > 0);
    if (biggestIncrease && biggestIncrease.previousMinor > 0) {
      const pctPart =
        biggestIncrease.deltaPercent !== null
          ? ` (+${biggestIncrease.deltaPercent}%)`
          : "";
      insights.push({
        id: "top-category-mover",
        title: `${biggestIncrease.category} saw the largest increase`,
        detail: `${biggestIncrease.category} increased ${fmt(biggestIncrease.deltaMinor)}${pctPart} from ${fmt(biggestIncrease.previousMinor)} in ${previousComparison.range.label} to ${fmt(biggestIncrease.currentMinor)}.`,
        tone: "negative",
        categoryFilter: biggestIncrease.category,
        typeFilter: "EXPENSE",
      });
    } else if (incomeBreakdown.length > 0 && incomeMinor > 0) {
      const topInc = incomeBreakdown[0];
      insights.push({
        id: "top-income-source",
        title: `Primary income source: ${topInc.category}`,
        detail: `${topInc.category} contributed ${topInc.percent}% of ${currency} income (${fmt(topInc.amountMinor)} across ${topInc.count} ${topInc.count === 1 ? "entry" : "entries"}).`,
        tone: "positive",
        categoryFilter: topInc.category,
        typeFilter: "INCOME",
      });
    }
  } else if (incomeBreakdown.length > 0 && incomeMinor > 0) {
    const topInc = incomeBreakdown[0];
    insights.push({
      id: "top-income-source",
      title: `Primary income source: ${topInc.category}`,
      detail: `${topInc.category} contributed ${topInc.percent}% of ${currency} income (${fmt(topInc.amountMinor)} across ${topInc.count} ${topInc.count === 1 ? "entry" : "entries"}).`,
      tone: "positive",
      categoryFilter: topInc.category,
      typeFilter: "INCOME",
    });
  }

  return insights;
}

/* -------------------------------------------------------------------------- */
/*  Main Pure Analytics Report Engine                                         */
/* -------------------------------------------------------------------------- */

export interface CalculateAnalyticsInput {
  accounts: readonly AccountRecord[];
  transactions: readonly TransactionRecord[];
  filters: AnalyticsFilterState;
  // Optional non-income/non-expense collections accepted to enforce explicit exclusion:
  transfers?: readonly TransferRecord[];
  currencyExchanges?: readonly CurrencyExchangeRecord[];
  goals?: readonly SavingsGoalStub[];
  goalHistory?: readonly GoalHistoryEvent[];
}

export function calculateAnalyticsReport(
  input: CalculateAnalyticsInput,
): AnalyticsReport {
  const { accounts, transactions, filters } = input;
  const currency = filters.currency;
  const accountsInCurrency = getAccountsForCurrency(accounts, currency);
  const validAccountIds = new Set(accountsInCurrency.map((a) => a.id));
  const resolvedAccountId =
    filters.accountId !== "ALL" && validAccountIds.has(filters.accountId)
      ? filters.accountId
      : "ALL";

  const period = resolveAnalyticsPeriodRange(filters.periodPreset, {
    todayIso: filters.todayIso,
    customStartDate: filters.customStartDate,
    customEndDate: filters.customEndDate,
  });

  // Strictly only TransactionRecord items matching selected currency & account
  // Starting balances, transfers, currency exchanges, and goal allocations/withdrawals are NEVER included.
  const currencyAllAccountsTxs = resolveScopedTransactions(
    transactions,
    accounts,
    currency,
    "ALL",
  );

  const scopedTxs =
    resolvedAccountId === "ALL"
      ? currencyAllAccountsTxs
      : currencyAllAccountsTxs.filter((tx) => tx.accountId === resolvedAccountId);

  const currentTxs = sortTransactionsNewestFirst(
    scopedTxs.filter((tx) => inDateRange(tx, period.current)),
  );
  const previousTxs = scopedTxs.filter((tx) => inDateRange(tx, period.previous));
  const yoyTxs = period.yearOverYear
    ? scopedTxs.filter((tx) => inDateRange(tx, period.yearOverYear!))
    : [];

  let incomeMinor = 0;
  let expenseMinor = 0;
  let incomeCount = 0;
  let expenseCount = 0;
  const currentExpenses: TransactionRecord[] = [];
  const currentIncomes: TransactionRecord[] = [];

  for (const tx of currentTxs) {
    if (tx.type === "INCOME") {
      incomeMinor += tx.amountPoisha;
      incomeCount += 1;
      currentIncomes.push(tx);
    } else {
      expenseMinor += tx.amountPoisha;
      expenseCount += 1;
      currentExpenses.push(tx);
    }
  }

  const netCashFlowMinor = incomeMinor - expenseMinor;
  const savingsRatePercent =
    incomeMinor > 0
      ? Math.round((netCashFlowMinor / incomeMinor) * 100)
      : null;
  const avgDailyExpenseMinor =
    period.current.dayCount > 0
      ? Math.round(expenseMinor / period.current.dayCount)
      : 0;

  const previousComparison = buildComparisonSummary(
    "Previous equivalent period",
    period.previous,
    incomeMinor,
    expenseMinor,
    netCashFlowMinor,
    previousTxs,
  );

  const yearOverYearComparison = period.yearOverYear
    ? buildComparisonSummary(
        "Same period last year",
        period.yearOverYear,
        incomeMinor,
        expenseMinor,
        netCashFlowMinor,
        yoyTxs,
      )
    : null;

  const prevExpenses = previousTxs.filter((tx) => tx.type === "EXPENSE");
  const prevIncomes = previousTxs.filter((tx) => tx.type === "INCOME");

  const expenseBreakdown = buildCategoryStats(
    currentExpenses,
    prevExpenses,
    expenseMinor,
    previousComparison.hasData,
  );
  const incomeBreakdown = buildCategoryStats(
    currentIncomes,
    prevIncomes,
    incomeMinor,
    previousComparison.hasData,
  );

  // Category movers (expenses present in either current or previous period)
  const curExpMap = buildCategoryMap(currentExpenses);
  const prevExpMap = buildCategoryMap(prevExpenses);
  const allExpCategories = new Set<string>([
    ...curExpMap.keys(),
    ...prevExpMap.keys(),
  ]);
  const categoryMovers: AnalyticsCategoryMover[] = Array.from(allExpCategories)
    .map((category) => {
      const currentMinor = curExpMap.get(category)?.amountMinor ?? 0;
      const previousMinor = prevExpMap.get(category)?.amountMinor ?? 0;
      return {
        category,
        currentMinor,
        previousMinor,
        deltaMinor: currentMinor - previousMinor,
        deltaPercent: calculateSafePercentDelta(
          currentMinor,
          previousMinor,
          previousComparison.hasData,
        ),
      };
    })
    .filter((m) => m.deltaMinor !== 0)
    .sort((a, b) => Math.abs(b.deltaMinor) - Math.abs(a.deltaMinor));

  // Account activity across accounts sharing selected currency for the current period
  const currentCurrencyAllAccTxs = currencyAllAccountsTxs.filter((tx) =>
    inDateRange(tx, period.current),
  );
  const accountStatsMap = new Map<
    string,
    { incomeMinor: number; expenseMinor: number; count: number }
  >();
  for (const acc of accountsInCurrency) {
    accountStatsMap.set(acc.id, { incomeMinor: 0, expenseMinor: 0, count: 0 });
  }
  for (const tx of currentCurrencyAllAccTxs) {
    const existing = accountStatsMap.get(tx.accountId);
    const target = existing ?? { incomeMinor: 0, expenseMinor: 0, count: 0 };
    if (tx.type === "INCOME") {
      target.incomeMinor += tx.amountPoisha;
    } else {
      target.expenseMinor += tx.amountPoisha;
    }
    target.count += 1;
    accountStatsMap.set(tx.accountId, target);
  }

  const accountById = new Map(accountsInCurrency.map((a) => [a.id, a]));
  const accountActivity: AnalyticsAccountStat[] = Array.from(
    accountStatsMap.entries(),
  )
    .map(([accId, st]) => {
      const acc = accountById.get(accId);
      return {
        accountId: accId,
        accountName: acc?.name ?? "Unknown Account",
        currency,
        archived: Boolean(acc?.archived),
        incomeMinor: st.incomeMinor,
        expenseMinor: st.expenseMinor,
        netCashFlowMinor: st.incomeMinor - st.expenseMinor,
        transactionCount: st.count,
      };
    })
    // Keep all non-archived accounts plus archived accounts that have historical activity
    .filter((stat) => !stat.archived || stat.transactionCount > 0)
    .sort((a, b) => {
      if (a.archived !== b.archived) return a.archived ? 1 : -1;
      const aVol = a.incomeMinor + a.expenseMinor;
      const bVol = b.incomeMinor + b.expenseMinor;
      return bVol - aVol;
    });

  const trendBuckets = buildTrendBuckets(currentTxs, filters.periodPreset, period.current);
  const donutSlices = buildDonutSlices(expenseBreakdown);
  const insights = generateDeterministicInsights({
    currency,
    incomeMinor,
    expenseMinor,
    netCashFlowMinor,
    incomeCount,
    expenseCount,
    savingsRatePercent,
    expenseBreakdown,
    incomeBreakdown,
    previousComparison,
    categoryMovers,
    periodLabel: period.current.label,
  });

  return {
    currency,
    accountId: resolvedAccountId,
    period,
    accountsInCurrency,
    totals: {
      incomeMinor,
      expenseMinor,
      netCashFlowMinor,
      incomeCount,
      expenseCount,
      totalCount: currentTxs.length,
      savingsRatePercent,
      avgDailyExpenseMinor,
    },
    expenseBreakdown,
    incomeBreakdown,
    donutSlices,
    trendBuckets,
    previousComparison,
    yearOverYearComparison,
    categoryMovers,
    accountActivity,
    insights,
    matchingTransactions: currentTxs,
  };
}

export function filterDrilldownTransactions(
  matchingTransactions: readonly TransactionRecord[],
  options: {
    category?: string | null;
    type?: TransactionType | null;
    donutSliceCategories?: readonly string[];
    bucketRange?: { startDateIso: string; endDateIso: string } | null;
  },
): TransactionRecord[] {
  return matchingTransactions.filter((tx) => {
    if (options.type && tx.type !== options.type) return false;

    if (options.category) {
      if (options.category === "Others" && options.donutSliceCategories) {
        if (options.donutSliceCategories.includes(tx.category)) {
          return false;
        }
      } else if (tx.category !== options.category) {
        return false;
      }
    }

    if (options.bucketRange) {
      if (
        tx.dateIso < options.bucketRange.startDateIso ||
        tx.dateIso > options.bucketRange.endDateIso
      ) {
        return false;
      }
    }

    return true;
  });
}
