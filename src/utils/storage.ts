import {
  AccountRecord,
  AccountType,
  CurrencyCode,
  CurrencyExchangeRecord,
  DEFAULT_ACCOUNT_ID,
  DEFAULT_ACCOUNT_NAME,
  GoalHistoryEvent,
  GoalStatus,
  LedgerStorageSchema,
  SavingsGoalStub,
  TransactionRecord,
  TransferRecord,
} from "../types/ledger";
import { getTodayDateIso, isValidDateIso } from "./finance";

export const LEDGER_STORAGE_KEY_V3 = "artho_ledger_v3";
export const LEDGER_STORAGE_KEY_V2 = "artho_ledger_v2";
export const LEDGER_STORAGE_KEY_V1 = "artho_ledger_v1";
export const CORRUPT_BACKUP_PREFIX = "artho_ledger_corrupt_bak_";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function createDefaultLedger(
  nowMs: number = Date.now(),
): LedgerStorageSchema {
  return {
    schemaVersion: 3,
    hasCompletedSetup: false,
    activeAccountId: DEFAULT_ACCOUNT_ID,
    profileName: "",
    darkModeEnabled: false,
    accounts: [
      {
        id: DEFAULT_ACCOUNT_ID,
        name: DEFAULT_ACCOUNT_NAME,
        currency: "BDT",
        accountType: "Bank account",
        startingBalancePoisha: 0,
        startingBalanceMinorUnits: 0,
        archived: false,
        createdAtEpochMs: nowMs,
        updatedAtEpochMs: nowMs,
      },
    ],
    transactions: [],
    transfers: [],
    currencyExchanges: [],
    customExpenseCategories: [],
    customIncomeCategories: [],
    goals: [],
    goalHistory: [],
  };
}

function normalizeCurrency(raw: unknown): CurrencyCode {
  if (raw === "USD" || raw === "EUR" || raw === "BDT") return raw;
  return "BDT";
}

function normalizeTransaction(raw: unknown): TransactionRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const type = r.type === "INCOME" || r.type === "EXPENSE" ? r.type : null;
  const amountPoisha =
    typeof r.amountPoisha === "number" &&
    Number.isInteger(r.amountPoisha) &&
    r.amountPoisha > 0
      ? r.amountPoisha
      : typeof r.amountMinorUnits === "number" &&
          Number.isInteger(r.amountMinorUnits) &&
          r.amountMinorUnits > 0
        ? r.amountMinorUnits
        : null;
  const description =
    typeof r.description === "string" ? r.description.trim() : "";
  const category = typeof r.category === "string" ? r.category.trim() : "";
  const dateIso = typeof r.dateIso === "string" ? r.dateIso : "";
  const currency = normalizeCurrency(r.currency);

  if (
    !type ||
    !amountPoisha ||
    !description ||
    !category ||
    !isValidDateIso(dateIso)
  ) {
    return null;
  }
  return {
    id: typeof r.id === "string" && r.id ? r.id : generateId("tx"),
    accountId:
      typeof r.accountId === "string" && r.accountId
        ? r.accountId
        : DEFAULT_ACCOUNT_ID,
    type,
    amountPoisha,
    currency,
    description,
    category,
    dateIso,
    createdAtEpochMs:
      typeof r.createdAtEpochMs === "number" ? r.createdAtEpochMs : Date.now(),
    updatedAtEpochMs:
      typeof r.updatedAtEpochMs === "number" ? r.updatedAtEpochMs : Date.now(),
  };
}

function normalizeAccount(raw: unknown, nowMs: number): AccountRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = typeof r.id === "string" && r.id ? r.id : generateId("acc");
  const name = typeof r.name === "string" && r.name ? r.name.trim() : "Account";
  const currency = normalizeCurrency(r.currency);
  const accountType: AccountType =
    typeof r.accountType === "string"
      ? (r.accountType as AccountType)
      : "Bank account";
  const startingBalanceMinorUnits =
    typeof r.startingBalanceMinorUnits === "number" &&
    Number.isInteger(r.startingBalanceMinorUnits) &&
    r.startingBalanceMinorUnits >= 0
      ? r.startingBalanceMinorUnits
      : typeof r.startingBalancePoisha === "number" &&
          Number.isInteger(r.startingBalancePoisha) &&
          r.startingBalancePoisha >= 0
        ? r.startingBalancePoisha
        : 0;
  const description =
    typeof r.description === "string" ? r.description.trim() : undefined;
  const archived = Boolean(r.archived);

  return {
    id,
    name,
    currency,
    accountType,
    startingBalancePoisha: startingBalanceMinorUnits,
    startingBalanceMinorUnits,
    description,
    archived,
    createdAtEpochMs:
      typeof r.createdAtEpochMs === "number" ? r.createdAtEpochMs : nowMs,
    updatedAtEpochMs:
      typeof r.updatedAtEpochMs === "number" ? r.updatedAtEpochMs : nowMs,
  };
}

function normalizeTransfer(raw: unknown): TransferRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const sourceAccountId =
    typeof r.sourceAccountId === "string" ? r.sourceAccountId : "";
  const destinationAccountId =
    typeof r.destinationAccountId === "string" ? r.destinationAccountId : "";
  const amountMinorUnits =
    typeof r.amountMinorUnits === "number" &&
    Number.isInteger(r.amountMinorUnits) &&
    r.amountMinorUnits > 0
      ? r.amountMinorUnits
      : 0;
  const currency = normalizeCurrency(r.currency);
  const dateIso =
    typeof r.dateIso === "string" && isValidDateIso(r.dateIso)
      ? r.dateIso
      : getTodayDateIso();

  if (!sourceAccountId || !destinationAccountId || amountMinorUnits <= 0) {
    return null;
  }

  return {
    id: typeof r.id === "string" && r.id ? r.id : generateId("tr"),
    sourceAccountId,
    destinationAccountId,
    currency,
    amountMinorUnits,
    description: typeof r.description === "string" ? r.description : undefined,
    dateIso,
    createdAtEpochMs:
      typeof r.createdAtEpochMs === "number" ? r.createdAtEpochMs : Date.now(),
  };
}

function normalizeExchange(raw: unknown): CurrencyExchangeRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const sourceAccountId =
    typeof r.sourceAccountId === "string" ? r.sourceAccountId : "";
  const destinationAccountId =
    typeof r.destinationAccountId === "string" ? r.destinationAccountId : "";
  const sourceAmountMinorUnits =
    typeof r.sourceAmountMinorUnits === "number" &&
    Number.isInteger(r.sourceAmountMinorUnits) &&
    r.sourceAmountMinorUnits > 0
      ? r.sourceAmountMinorUnits
      : 0;
  const destinationAmountMinorUnits =
    typeof r.destinationAmountMinorUnits === "number" &&
    Number.isInteger(r.destinationAmountMinorUnits) &&
    r.destinationAmountMinorUnits > 0
      ? r.destinationAmountMinorUnits
      : 0;
  const sourceCurrency = normalizeCurrency(r.sourceCurrency);
  const destinationCurrency =
    r.destinationCurrency === "BDT" ||
    r.destinationCurrency === "USD" ||
    r.destinationCurrency === "EUR"
      ? r.destinationCurrency
      : "USD";
  const exchangeRate =
    typeof r.exchangeRate === "number" && r.exchangeRate > 0
      ? r.exchangeRate
      : 1.0;
  const dateIso =
    typeof r.dateIso === "string" && isValidDateIso(r.dateIso)
      ? r.dateIso
      : getTodayDateIso();

  if (
    !sourceAccountId ||
    !destinationAccountId ||
    sourceAmountMinorUnits <= 0 ||
    destinationAmountMinorUnits <= 0
  ) {
    return null;
  }

  return {
    id: typeof r.id === "string" && r.id ? r.id : generateId("ex"),
    sourceAccountId,
    destinationAccountId,
    sourceCurrency,
    destinationCurrency,
    sourceAmountMinorUnits,
    destinationAmountMinorUnits,
    exchangeRate,
    feeMinorUnits:
      typeof r.feeMinorUnits === "number" ? r.feeMinorUnits : undefined,
    dateIso,
    createdAtEpochMs:
      typeof r.createdAtEpochMs === "number" ? r.createdAtEpochMs : Date.now(),
  };
}

function normalizeGoals(rawGoals: unknown, defaultAccountId: string, nowMs: number): SavingsGoalStub[] {
  if (!Array.isArray(rawGoals)) return [];
  return rawGoals.map((g: Record<string, unknown>) => ({
    id: typeof g?.id === "string" ? g.id : generateId("goal"),
    accountId: typeof g?.accountId === "string" ? g.accountId : defaultAccountId,
    name: typeof g?.name === "string" ? g.name : "Savings Goal",
    targetMinorUnits:
      typeof g?.targetMinorUnits === "number" && g.targetMinorUnits > 0
        ? g.targetMinorUnits
        : 100000,
    allocatedMinorUnits:
      typeof g?.allocatedMinorUnits === "number" && g.allocatedMinorUnits >= 0
        ? g.allocatedMinorUnits
        : 0,
    currency: normalizeCurrency(g?.currency),
    category: typeof g?.category === "string" ? g.category : "Personal",
    description: typeof g?.description === "string" ? g.description : undefined,
    targetDateIso:
      typeof g?.targetDateIso === "string" ? g.targetDateIso : undefined,
    status: (g?.status === "paused" || g?.status === "completed"
      ? g.status
      : "active") as GoalStatus,
    createdAtEpochMs:
      typeof g?.createdAtEpochMs === "number" ? g.createdAtEpochMs : nowMs,
    updatedAtEpochMs:
      typeof g?.updatedAtEpochMs === "number" ? g.updatedAtEpochMs : nowMs,
  }));
}

function normalizeGoalHistory(rawHistory: unknown, nowMs: number): GoalHistoryEvent[] {
  if (!Array.isArray(rawHistory)) return [];
  return rawHistory.map((h: Record<string, unknown>) => ({
    id: typeof h?.id === "string" ? h.id : generateId("hist"),
    goalId: typeof h?.goalId === "string" ? h.goalId : "",
    goalName: typeof h?.goalName === "string" ? h.goalName : "",
    actionType: (typeof h?.actionType === "string"
      ? h.actionType
      : "CREATED") as GoalHistoryEvent["actionType"],
    amountPoisha:
      typeof h?.amountPoisha === "number" ? h.amountPoisha : undefined,
    timestampEpochMs:
      typeof h?.timestampEpochMs === "number" ? h.timestampEpochMs : nowMs,
    dateIso: typeof h?.dateIso === "string" ? h.dateIso : "",
  }));
}

function validateAndHydrateLedger(
  parsed: Record<string, unknown>,
  nowMs: number,
  targetVersion: 2 | 3,
): LedgerStorageSchema | null {
  if (parsed.schemaVersion !== 2 && parsed.schemaVersion !== 3) return null;
  const base = createDefaultLedger(nowMs);

  const rawAccounts = Array.isArray(parsed.accounts) ? parsed.accounts : [];
  const accounts = rawAccounts
    .map((acc) => normalizeAccount(acc, nowMs))
    .filter((acc): acc is AccountRecord => acc !== null);
  const finalAccounts = accounts.length > 0 ? accounts : base.accounts;

  const accountCurrencyById = new Map<string, CurrencyCode>();
  for (const acc of finalAccounts) {
    accountCurrencyById.set(acc.id, acc.currency);
  }

  const rawTxs = Array.isArray(parsed.transactions) ? parsed.transactions : [];
  const transactions = rawTxs
    .map(normalizeTransaction)
    .filter((tx): tx is TransactionRecord => tx !== null)
    .map((tx) => {
      const matchedCurrency = accountCurrencyById.get(tx.accountId);
      return matchedCurrency ? { ...tx, currency: matchedCurrency } : tx;
    });

  const rawTransfers = Array.isArray(parsed.transfers) ? parsed.transfers : [];
  const transfers = rawTransfers
    .map(normalizeTransfer)
    .filter((tr): tr is TransferRecord => tr !== null);

  const rawExchanges = Array.isArray(parsed.currencyExchanges)
    ? parsed.currencyExchanges
    : [];
  const currencyExchanges = rawExchanges
    .map(normalizeExchange)
    .filter((ex): ex is CurrencyExchangeRecord => ex !== null);

  return {
    schemaVersion: targetVersion,
    hasCompletedSetup: Boolean(parsed.hasCompletedSetup),
    activeAccountId:
      typeof parsed.activeAccountId === "string" && parsed.activeAccountId
        ? parsed.activeAccountId
        : finalAccounts[0].id,
    profileName:
      typeof parsed.profileName === "string"
        ? parsed.profileName.slice(0, 40)
        : "",
    darkModeEnabled: Boolean(parsed.darkModeEnabled),
    activeLogoUrl:
      typeof parsed.activeLogoUrl === "string" && parsed.activeLogoUrl
        ? parsed.activeLogoUrl
        : undefined,
    accounts: finalAccounts,
    transactions,
    transfers,
    currencyExchanges,
    customExpenseCategories: Array.isArray(parsed.customExpenseCategories)
      ? parsed.customExpenseCategories.filter(
          (c): c is string => typeof c === "string",
        )
      : [],
    customIncomeCategories: Array.isArray(parsed.customIncomeCategories)
      ? parsed.customIncomeCategories.filter(
          (c): c is string => typeof c === "string",
        )
      : [],
    goals: normalizeGoals(parsed.goals, finalAccounts[0].id, nowMs),
    goalHistory: normalizeGoalHistory(parsed.goalHistory, nowMs),
  };
}

function migrateV1ToV2(
  v1: Record<string, unknown>,
  nowMs: number,
): LedgerStorageSchema {
  const base = createDefaultLedger(nowMs);
  const startBal =
    typeof v1.startingBalancePoisha === "number" &&
    Number.isInteger(v1.startingBalancePoisha) &&
    v1.startingBalancePoisha >= 0
      ? v1.startingBalancePoisha
      : 0;
  const rawTxs = Array.isArray(v1.transactions) ? v1.transactions : [];
  const transactions = rawTxs
    .map(normalizeTransaction)
    .filter((tx): tx is TransactionRecord => tx !== null);

  return {
    ...base,
    schemaVersion: 2,
    hasCompletedSetup: Boolean(v1.hasCompletedSetup || v1.profileName || startBal > 0 || transactions.length > 0),
    profileName:
      typeof v1.profileName === "string" ? v1.profileName.slice(0, 40) : "",
    darkModeEnabled: Boolean(v1.darkModeEnabled),
    accounts: [
      {
        ...base.accounts[0],
        startingBalancePoisha: startBal,
        startingBalanceMinorUnits: startBal,
      },
    ],
    transactions,
  };
}

export interface LoadLedgerResult {
  ledger: LedgerStorageSchema;
  migratedFromV1: boolean;
  recoveredFromCorrupt: boolean;
  backupKey: string | null;
}

export function loadLedger(
  storage: StorageLike | null,
  nowMs: number = Date.now(),
): LoadLedgerResult {
  if (!storage) {
    return {
      ledger: createDefaultLedger(nowMs),
      migratedFromV1: false,
      recoveredFromCorrupt: false,
      backupKey: null,
    };
  }

  // Try loading V3 first
  const rawV3 = storage.getItem(LEDGER_STORAGE_KEY_V3);
  if (rawV3 !== null) {
    try {
      const parsed = JSON.parse(rawV3);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const hydrated = validateAndHydrateLedger(
          parsed as Record<string, unknown>,
          nowMs,
          3,
        );
        if (hydrated) {
          return {
            ledger: hydrated,
            migratedFromV1: false,
            recoveredFromCorrupt: false,
            backupKey: null,
          };
        }
      }
      throw new Error("Invalid v3 schema structure");
    } catch {
      const backupKey = `${CORRUPT_BACKUP_PREFIX}${nowMs}`;
      storage.setItem(backupKey, rawV3);
      const fresh = createDefaultLedger(nowMs);
      storage.setItem(LEDGER_STORAGE_KEY_V3, JSON.stringify(fresh));
      return {
        ledger: fresh,
        migratedFromV1: false,
        recoveredFromCorrupt: true,
        backupKey,
      };
    }
  }

  // Try loading or recovering V2
  const rawV2 = storage.getItem(LEDGER_STORAGE_KEY_V2);
  if (rawV2 !== null) {
    try {
      const parsed = JSON.parse(rawV2);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const hydrated = validateAndHydrateLedger(
          parsed as Record<string, unknown>,
          nowMs,
          3,
        );
        if (hydrated) {
          return {
            ledger: hydrated,
            migratedFromV1: false,
            recoveredFromCorrupt: false,
            backupKey: null,
          };
        }
      }
      throw new Error("Invalid v2 schema structure");
    } catch {
      const backupKey = `${CORRUPT_BACKUP_PREFIX}${nowMs}`;
      storage.setItem(backupKey, rawV2);
      const fresh = createDefaultLedger(nowMs);
      storage.setItem(LEDGER_STORAGE_KEY_V2, JSON.stringify(fresh));
      return {
        ledger: fresh,
        migratedFromV1: false,
        recoveredFromCorrupt: true,
        backupKey,
      };
    }
  }

  // Try migrating V1 -> V2
  const rawV1 = storage.getItem(LEDGER_STORAGE_KEY_V1);
  if (rawV1 !== null) {
    try {
      const parsed = JSON.parse(rawV1);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const migrated = migrateV1ToV2(parsed as Record<string, unknown>, nowMs);
        storage.setItem(LEDGER_STORAGE_KEY_V2, JSON.stringify(migrated));
        return {
          ledger: migrated,
          migratedFromV1: true,
          recoveredFromCorrupt: false,
          backupKey: null,
        };
      }
    } catch {
      const backupKey = `${CORRUPT_BACKUP_PREFIX}${nowMs}`;
      storage.setItem(backupKey, rawV1);
      const fresh = createDefaultLedger(nowMs);
      storage.setItem(LEDGER_STORAGE_KEY_V2, JSON.stringify(fresh));
      return {
        ledger: fresh,
        migratedFromV1: false,
        recoveredFromCorrupt: true,
        backupKey,
      };
    }
  }

  const fresh = createDefaultLedger(nowMs);
  return {
    ledger: fresh,
    migratedFromV1: false,
    recoveredFromCorrupt: false,
    backupKey: null,
  };
}

export function saveLedger(
  storage: StorageLike | null,
  ledger: LedgerStorageSchema,
): void {
  if (!storage) return;
  storage.setItem(LEDGER_STORAGE_KEY_V3, JSON.stringify(ledger));
}

export function generateId(prefix: string = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export class SubmissionGuard {
  private readonly processedTokens = new Set<string>();

  public claim(submissionToken: string): boolean {
    if (!submissionToken || this.processedTokens.has(submissionToken)) {
      return false;
    }
    this.processedTokens.add(submissionToken);
    return true;
  }

  public hasClaimed(submissionToken: string): boolean {
    return this.processedTokens.has(submissionToken);
  }
}
