export type CurrencyCode = "BDT";
export type TransactionType = "INCOME" | "EXPENSE";

export type AppView = "dashboard" | "transactions" | "analytics" | "settings";

export interface AccountRecord {
  id: string;
  name: string;
  currency: CurrencyCode;
  startingBalancePoisha: number;
  createdAtEpochMs: number;
}

export interface TransactionRecord {
  id: string;
  accountId: string;
  type: TransactionType;
  amountPoisha: number;
  currency: CurrencyCode;
  description: string;
  category: string;
  dateIso: string; // YYYY-MM-DD
  createdAtEpochMs: number;
  updatedAtEpochMs: number;
}

export interface SavingsGoalStub {
  id: string;
  name: string;
  targetMinorUnits: number;
  allocatedMinorUnits: number;
  currency: CurrencyCode;
}

export interface ExchangeRateRecord {
  baseCurrency: string;
  quoteCurrency: string;
  rateMicros: number;
  effectiveDateIso: string;
}

export interface LedgerStorageSchema {
  schemaVersion: 2;
  hasCompletedSetup: boolean;
  activeAccountId: string;
  profileName: string;
  darkModeEnabled: boolean;
  activeLogoUrl?: string;
  accounts: AccountRecord[];
  transactions: TransactionRecord[];
  customExpenseCategories: string[];
  customIncomeCategories: string[];
  goals: SavingsGoalStub[];
}

export const DEFAULT_ACCOUNT_ID = "acc_primary_bdt";
export const DEFAULT_ACCOUNT_NAME = "Primary Account";

export const DEFAULT_EXPENSE_CATEGORIES: readonly string[] = [
  "Food & Dining",
  "Groceries",
  "Shopping",
  "Transport",
  "Bills & Utilities",
  "Housing & Rent",
  "Health",
  "Education",
  "Entertainment",
  "Other",
];

export const DEFAULT_INCOME_CATEGORIES: readonly string[] = [
  "Salary",
  "Freelance",
  "Business",
  "Investment",
  "Gift",
  "Refund",
  "Other",
];

export const DONUT_PALETTE: readonly string[] = [
  "#5B4BE8",
  "#4B7BEC",
  "#F7A63B",
  "#1AB896",
  "#B5BCD6",
];
