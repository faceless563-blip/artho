import {
  CurrencyCode,
  DONUT_PALETTE,
  TransactionRecord,
  TransactionType,
} from "../types/ledger";
import { parseAmountToMinorUnits, parseBdtToPoisha } from "./money";

const MONTH_SHORT_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const MONTH_FULL_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export function getTodayDateIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getCurrentYearMonth(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month1To12: number): number {
  switch (month1To12) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

export function isValidDateIso(dateIso: string): boolean {
  if (typeof dateIso !== "string") return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return false;
  const year = Number(dateIso.slice(0, 4));
  const month = Number(dateIso.slice(5, 7));
  const day = Number(dateIso.slice(8, 10));
  if (year < 1900 || year > 2100) return false;
  if (month < 1 || month > 12) return false;
  const maxDay = daysInMonth(year, month);
  return day >= 1 && day <= maxDay;
}

export function shiftYearMonth(yearMonth: string, deltaMonths: number): string {
  const [yearStr, monthStr] = yearMonth.split("-");
  const year = Number(yearStr);
  const monthIndex = Number(monthStr) - 1;
  const totalMonths = year * 12 + monthIndex + deltaMonths;
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonthIndex = ((totalMonths % 12) + 12) % 12;
  return `${nextYear}-${String(nextMonthIndex + 1).padStart(2, "0")}`;
}

export function shiftDateIsoDays(dateIso: string, deltaDays: number): string {
  const [y, m, d] = dateIso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return getTodayDateIso(dt);
}

export function formatMonthYearLabel(yearMonth: string): string {
  const [yearStr, monthStr] = yearMonth.split("-");
  const monthIndex = Number(monthStr) - 1;
  const monthName = MONTH_FULL_NAMES[monthIndex] ?? "January";
  return `${monthName} ${yearStr}`;
}

export function formatShortMonthLabel(yearMonth: string): string {
  const monthIndex = Number(yearMonth.slice(5, 7)) - 1;
  return MONTH_SHORT_NAMES[monthIndex] ?? "Jan";
}

export function formatDisplayDate(dateIso: string): string {
  if (!isValidDateIso(dateIso)) return dateIso;
  const year = dateIso.slice(0, 4);
  const monthIndex = Number(dateIso.slice(5, 7)) - 1;
  const day = Number(dateIso.slice(8, 10));
  const monthShort = MONTH_SHORT_NAMES[monthIndex] ?? "Jan";
  return `${day} ${monthShort} ${year}`;
}

/**
 * Time-of-day greeting:
 * Hour 5..11 -> "Good morning", 12..16 -> "Good afternoon", else "Good evening".
 * Appends ", <Name>!" if profileName is non-blank, else "!".
 */
export function getGreeting(profileName: string, now: Date = new Date()): string {
  const hour = now.getHours();
  let prefix = "Good evening";
  if (hour >= 5 && hour <= 11) {
    prefix = "Good morning";
  } else if (hour >= 12 && hour <= 16) {
    prefix = "Good afternoon";
  }
  const trimmed = profileName.trim();
  return trimmed.length > 0 ? `${prefix}, ${trimmed}!` : `${prefix}!`;
}

/**
 * Sorts newest-first by: dateIso desc -> createdAtEpochMs desc -> id desc
 */
export function sortTransactionsNewestFirst(
  transactions: readonly TransactionRecord[],
): TransactionRecord[] {
  return [...transactions].sort((a, b) => {
    if (a.dateIso !== b.dateIso) {
      return a.dateIso > b.dateIso ? -1 : 1;
    }
    if (a.createdAtEpochMs !== b.createdAtEpochMs) {
      return b.createdAtEpochMs - a.createdAtEpochMs;
    }
    if (a.id !== b.id) {
      return a.id > b.id ? -1 : 1;
    }
    return 0;
  });
}

export interface TransactionValidationInput {
  amountRaw: string;
  description: string;
  category: string;
  dateIso: string;
  currency?: CurrencyCode;
}

export interface TransactionValidationResult {
  valid: boolean;
  amountPoisha?: number;
  errors: {
    amount?: string;
    description?: string;
    category?: string;
    dateIso?: string;
  };
}

export function validateTransactionInput(
  input: TransactionValidationInput,
): TransactionValidationResult {
  const errors: TransactionValidationResult["errors"] = {};
  const currency: CurrencyCode = input.currency ?? "BDT";

  const strippedAmount = input.amountRaw.trim().replace(/^[৳$€]/, "").trim();
  let amountPoisha: number | undefined;
  if (strippedAmount.length === 0) {
    errors.amount = `Enter an amount in ${currency}.`;
  } else {
    const parsed =
      currency === "BDT"
        ? parseBdtToPoisha(input.amountRaw)
        : parseAmountToMinorUnits(input.amountRaw, currency);
    if (parsed === null) {
      errors.amount =
        "Enter a valid positive amount (up to 2 decimal places).";
    } else if (parsed === 0) {
      errors.amount = "Amount must be greater than zero.";
    } else {
      amountPoisha = parsed;
    }
  }

  const trimmedDesc = input.description.trim();
  if (trimmedDesc.length === 0) {
    errors.description = "Enter a description.";
  } else if (trimmedDesc.length > 120) {
    errors.description = "Description must be 120 characters or fewer.";
  }

  const trimmedCat = input.category.trim();
  if (trimmedCat.length === 0) {
    errors.category = "Select or enter a category.";
  } else if (trimmedCat.length > 40) {
    errors.category = "Category must be 40 characters or fewer.";
  }

  if (!isValidDateIso(input.dateIso)) {
    errors.dateIso = "Use a valid YYYY-MM-DD date.";
  }

  const valid = Object.keys(errors).length === 0;
  return {
    valid,
    amountPoisha: valid ? amountPoisha : undefined,
    errors,
  };
}

export function validateProfileName(name: string): string | null {
  if (name.trim().length > 40) {
    return "Name must be 40 characters or fewer.";
  }
  return null;
}

export function validateStartingBalance(raw: string): {
  valid: boolean;
  poisha?: number;
  error?: string;
} {
  const stripped = raw.trim().replace(/^৳/, "").trim();
  if (stripped.length === 0) {
    return { valid: true, poisha: 0 };
  }
  const parsed = parseBdtToPoisha(raw);
  if (parsed === null) {
    return {
      valid: false,
      error: "Enter a valid non-negative BDT amount (up to 2 decimal places).",
    };
  }
  return { valid: true, poisha: parsed };
}

export interface LedgerTotals {
  startingBalancePoisha: number;
  totalIncomePoisha: number;
  totalExpensePoisha: number;
  totalBalancePoisha: number;
  totalReservedPoisha: number;
  availableBalancePoisha: number;
  netCashFlowPoisha: number;
}

export function calculateLedgerTotals(
  startingBalancePoisha: number,
  transactions: readonly TransactionRecord[],
  goals: readonly { status?: string; allocatedMinorUnits: number }[] = [],
): LedgerTotals {
  let totalIncomePoisha = 0;
  let totalExpensePoisha = 0;
  for (const tx of transactions) {
    if (tx.type === "INCOME") {
      totalIncomePoisha += tx.amountPoisha;
    } else {
      totalExpensePoisha += tx.amountPoisha;
    }
  }
  const totalBalancePoisha =
    startingBalancePoisha + totalIncomePoisha - totalExpensePoisha;

  let totalReservedPoisha = 0;
  for (const g of goals) {
    if (!g.status || g.status === "active" || g.status === "paused") {
      totalReservedPoisha += g.allocatedMinorUnits;
    }
  }

  const availableBalancePoisha = Math.max(
    0,
    totalBalancePoisha - totalReservedPoisha,
  );

  return {
    startingBalancePoisha,
    totalIncomePoisha,
    totalExpensePoisha,
    totalBalancePoisha,
    totalReservedPoisha,
    availableBalancePoisha,
    netCashFlowPoisha: totalIncomePoisha - totalExpensePoisha,
  };
}

export function calculateMomDeltaPercent(
  currentPoisha: number,
  previousPoisha: number,
): number | null {
  if (previousPoisha <= 0) return null;
  return Math.round(((currentPoisha - previousPoisha) / previousPoisha) * 100);
}

export interface CategorySummary {
  category: string;
  amountPoisha: number;
  count: number;
  percent: number;
}

export interface DonutSlice {
  category: string;
  amountPoisha: number;
  percent: number;
  color: string;
}

export interface MonthMetrics {
  yearMonth: string;
  incomePoisha: number;
  expensePoisha: number;
  netCashFlowPoisha: number;
  incomeCount: number;
  expenseCount: number;
  prevIncomePoisha: number;
  prevExpensePoisha: number;
  incomeMomDeltaPercent: number | null;
  expenseMomDeltaPercent: number | null;
  expenseBreakdown: CategorySummary[];
  incomeBreakdown: CategorySummary[];
}

function buildCategoryBreakdown(
  items: readonly TransactionRecord[],
  totalPoisha: number,
): CategorySummary[] {
  const map = new Map<string, { amountPoisha: number; count: number }>();
  for (const tx of items) {
    const existing = map.get(tx.category);
    if (existing) {
      existing.amountPoisha += tx.amountPoisha;
      existing.count += 1;
    } else {
      map.set(tx.category, { amountPoisha: tx.amountPoisha, count: 1 });
    }
  }
  const rows: CategorySummary[] = [];
  for (const [category, stats] of map.entries()) {
    const percent =
      totalPoisha > 0
        ? Math.round((stats.amountPoisha / totalPoisha) * 100)
        : 0;
    rows.push({
      category,
      amountPoisha: stats.amountPoisha,
      count: stats.count,
      percent,
    });
  }
  return rows.sort((a, b) => {
    if (b.amountPoisha !== a.amountPoisha) {
      return b.amountPoisha - a.amountPoisha;
    }
    return a.category.localeCompare(b.category);
  });
}

export function calculateMonthMetrics(
  transactions: readonly TransactionRecord[],
  yearMonth: string,
): MonthMetrics {
  const prevYearMonth = shiftYearMonth(yearMonth, -1);
  const currentPrefix = `${yearMonth}-`;
  const prevPrefix = `${prevYearMonth}-`;

  let incomePoisha = 0;
  let expensePoisha = 0;
  let incomeCount = 0;
  let expenseCount = 0;
  let prevIncomePoisha = 0;
  let prevExpensePoisha = 0;

  const monthExpenses: TransactionRecord[] = [];
  const monthIncomes: TransactionRecord[] = [];

  for (const tx of transactions) {
    if (tx.dateIso.startsWith(currentPrefix)) {
      if (tx.type === "INCOME") {
        incomePoisha += tx.amountPoisha;
        incomeCount += 1;
        monthIncomes.push(tx);
      } else {
        expensePoisha += tx.amountPoisha;
        expenseCount += 1;
        monthExpenses.push(tx);
      }
    } else if (tx.dateIso.startsWith(prevPrefix)) {
      if (tx.type === "INCOME") {
        prevIncomePoisha += tx.amountPoisha;
      } else {
        prevExpensePoisha += tx.amountPoisha;
      }
    }
  }

  return {
    yearMonth,
    incomePoisha,
    expensePoisha,
    netCashFlowPoisha: incomePoisha - expensePoisha,
    incomeCount,
    expenseCount,
    prevIncomePoisha,
    prevExpensePoisha,
    incomeMomDeltaPercent: calculateMomDeltaPercent(
      incomePoisha,
      prevIncomePoisha,
    ),
    expenseMomDeltaPercent: calculateMomDeltaPercent(
      expensePoisha,
      prevExpensePoisha,
    ),
    expenseBreakdown: buildCategoryBreakdown(monthExpenses, expensePoisha),
    incomeBreakdown: buildCategoryBreakdown(monthIncomes, incomePoisha),
  };
}

/**
 * Sorts month expenses descending; shows top 4 categories and collapses remaining into "Others" (max 5 slices).
 */
export function collapseForDonut(
  expensesByCategory: readonly CategorySummary[],
): DonutSlice[] {
  const sorted = [...expensesByCategory]
    .filter((c) => c.amountPoisha > 0)
    .sort((a, b) => b.amountPoisha - a.amountPoisha);

  if (sorted.length === 0) return [];

  const total = sorted.reduce((acc, c) => acc + c.amountPoisha, 0);

  if (sorted.length <= 4) {
    return sorted.map((c, idx) => ({
      category: c.category,
      amountPoisha: c.amountPoisha,
      percent: total > 0 ? Math.round((c.amountPoisha / total) * 100) : 0,
      color: DONUT_PALETTE[idx] ?? DONUT_PALETTE[4],
    }));
  }

  const top4 = sorted.slice(0, 4);
  const rest = sorted.slice(4);
  const othersAmount = rest.reduce((acc, c) => acc + c.amountPoisha, 0);

  const slices: DonutSlice[] = top4.map((c, idx) => ({
    category: c.category,
    amountPoisha: c.amountPoisha,
    percent: total > 0 ? Math.round((c.amountPoisha / total) * 100) : 0,
    color: DONUT_PALETTE[idx],
  }));

  slices.push({
    category: "Others",
    amountPoisha: othersAmount,
    percent: total > 0 ? Math.round((othersAmount / total) * 100) : 0,
    color: DONUT_PALETTE[4],
  });

  return slices;
}

export interface MonthlySeriesPoint {
  yearMonth: string;
  label: string;
  incomePoisha: number;
  expensePoisha: number;
}

export function buildFiveMonthSeries(
  transactions: readonly TransactionRecord[],
  anchorYearMonth: string,
): MonthlySeriesPoint[] {
  const months: string[] = [];
  for (let offset = -4; offset <= 0; offset++) {
    months.push(shiftYearMonth(anchorYearMonth, offset));
  }

  const totals = new Map<string, { incomePoisha: number; expensePoisha: number }>();
  for (const m of months) {
    totals.set(m, { incomePoisha: 0, expensePoisha: 0 });
  }

  for (const tx of transactions) {
    const ym = tx.dateIso.slice(0, 7);
    const bucket = totals.get(ym);
    if (bucket) {
      if (tx.type === "INCOME") {
        bucket.incomePoisha += tx.amountPoisha;
      } else {
        bucket.expensePoisha += tx.amountPoisha;
      }
    }
  }

  return months.map((ym) => {
    const bucket = totals.get(ym)!;
    return {
      yearMonth: ym,
      label: formatShortMonthLabel(ym),
      incomePoisha: bucket.incomePoisha,
      expensePoisha: bucket.expensePoisha,
    };
  });
}

export type DatePreset = "ALL" | "THIS_MONTH" | "LAST_30_DAYS" | "CUSTOM";
export type TypeFilter = "ALL" | TransactionType;

export interface TransactionFilters {
  query: string;
  type: TypeFilter;
  datePreset: DatePreset;
  customStartDate?: string;
  customEndDate?: string;
  activeMonth?: string;
  todayIso?: string;
}

export function filterTransactions(
  transactions: readonly TransactionRecord[],
  filters: TransactionFilters,
): TransactionRecord[] {
  const queryLower = filters.query.trim().toLowerCase();
  const todayIso = filters.todayIso ?? getTodayDateIso();
  const activeMonth = filters.activeMonth ?? todayIso.slice(0, 7);
  const last30Start = shiftDateIsoDays(todayIso, -29);

  const filtered = transactions.filter((tx) => {
    if (filters.type !== "ALL" && tx.type !== filters.type) {
      return false;
    }

    if (queryLower.length > 0) {
      const descMatch = tx.description.toLowerCase().includes(queryLower);
      const catMatch = tx.category.toLowerCase().includes(queryLower);
      if (!descMatch && !catMatch) {
        return false;
      }
    }

    if (filters.datePreset === "THIS_MONTH") {
      if (!tx.dateIso.startsWith(`${activeMonth}-`)) {
        return false;
      }
    } else if (filters.datePreset === "LAST_30_DAYS") {
      if (tx.dateIso < last30Start || tx.dateIso > todayIso) {
        return false;
      }
    } else if (filters.datePreset === "CUSTOM") {
      if (
        filters.customStartDate &&
        isValidDateIso(filters.customStartDate) &&
        tx.dateIso < filters.customStartDate
      ) {
        return false;
      }
      if (
        filters.customEndDate &&
        isValidDateIso(filters.customEndDate) &&
        tx.dateIso > filters.customEndDate
      ) {
        return false;
      }
    }

    return true;
  });

  return sortTransactionsNewestFirst(filtered);
}
