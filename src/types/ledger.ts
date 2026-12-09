export type CurrencyCode = "BDT" | "USD" | "EUR";
export type DisplayCurrencyCode = CurrencyCode;
export type TransactionType = "INCOME" | "EXPENSE";

export type AppView =
  | "dashboard"
  | "transactions"
  | "goals"
  | "accounts"
  | "analytics"
  | "settings";

export type AccountType =
  | "Bank account"
  | "Cash"
  | "Mobile wallet"
  | "Card"
  | "Savings"
  | "Other";

export type GoalStatus = "active" | "paused" | "completed";

export type GoalCategory =
  | "Electronics"
  | "Education"
  | "Travel"
  | "Emergency Fund"
  | "Personal"
  | "Lifestyle"
  | "Other";

export type GoalActionType =
  | "CREATED"
  | "ALLOCATED"
  | "WITHDRAWN"
  | "EDITED"
  | "PAUSED"
  | "RESUMED"
  | "COMPLETED"
  | "DELETED";

export interface GoalHistoryEvent {
  id: string;
  goalId: string;
  goalName: string;
  actionType: GoalActionType;
  amountPoisha?: number;
  timestampEpochMs: number;
  dateIso: string; // YYYY-MM-DD
}

export interface AccountRecord {
  id: string;
  name: string;
  currency: CurrencyCode;
  accountType?: AccountType;
  startingBalancePoisha: number;
  startingBalanceMinorUnits?: number;
  description?: string;
  archived?: boolean;
  createdAtEpochMs: number;
  updatedAtEpochMs?: number;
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

export interface TransferRecord {
  id: string;
  sourceAccountId: string;
  destinationAccountId: string;
  currency: CurrencyCode;
  amountMinorUnits: number;
  description?: string;
  dateIso: string; // YYYY-MM-DD
  createdAtEpochMs: number;
}

export interface CurrencyExchangeRecord {
  id: string;
  sourceAccountId: string;
  destinationAccountId: string;
  sourceCurrency: CurrencyCode;
  destinationCurrency: CurrencyCode;
  sourceAmountMinorUnits: number;
  destinationAmountMinorUnits: number;
  exchangeRate: number;
  feeMinorUnits?: number;
  dateIso: string; // YYYY-MM-DD
  createdAtEpochMs: number;
}

export interface SavingsGoalStub {
  id: string;
  accountId?: string;
  name: string;
  targetMinorUnits: number; // integer minor units
  allocatedMinorUnits: number; // integer minor units
  currency: CurrencyCode;
  category: string;
  description?: string;
  targetDateIso?: string; // YYYY-MM-DD
  status: GoalStatus;
  createdAtEpochMs: number;
  updatedAtEpochMs: number;
}

export interface ExchangeRateRecord {
  baseCurrency: string;
  quoteCurrency: string;
  rateMicros: number;
  effectiveDateIso: string;
}

export interface LedgerStorageSchema {
  schemaVersion: 2 | 3;
  hasCompletedSetup: boolean;
  activeAccountId: string;
  profileName: string;
  darkModeEnabled: boolean;
  activeLogoUrl?: string;
  accounts: AccountRecord[];
  transactions: TransactionRecord[];
  transfers?: TransferRecord[];
  currencyExchanges?: CurrencyExchangeRecord[];
  customExpenseCategories: string[];
  customIncomeCategories: string[];
  goals: SavingsGoalStub[];
  goalHistory?: GoalHistoryEvent[];
}

export const DEFAULT_ACCOUNT_ID = "acc_primary_bdt";
export const DEFAULT_ACCOUNT_NAME = "Primary Account";

export const SUPPORTED_CURRENCIES: readonly CurrencyCode[] = [
  "BDT",
  "USD",
  "EUR",
];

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
