import {
  DEFAULT_ACCOUNT_ID,
  DEFAULT_ACCOUNT_NAME,
  LedgerStorageSchema,
  TransactionRecord,
} from "../types/ledger";

export const LEDGER_STORAGE_KEY_V2 = "artho_ledger_v2";
export const LEDGER_STORAGE_KEY_V1 = "artho_ledger_v1";
export const CORRUPT_BACKUP_PREFIX = "artho_ledger_corrupt_bak_";

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function createDefaultLedger(nowMs: number = Date.now()): LedgerStorageSchema {
  return {
    schemaVersion: 2,
    hasCompletedSetup: false,
    activeAccountId: DEFAULT_ACCOUNT_ID,
    profileName: "",
    darkModeEnabled: false,
    accounts: [
      {
        id: DEFAULT_ACCOUNT_ID,
        name: DEFAULT_ACCOUNT_NAME,
        currency: "BDT",
        startingBalancePoisha: 0,
        createdAtEpochMs: nowMs,
      },
    ],
    transactions: [],
    customExpenseCategories: [],
    customIncomeCategories: [],
    goals: [],
  };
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
      : null;
  const description = typeof r.description === "string" ? r.description.trim() : "";
  const category = typeof r.category === "string" ? r.category.trim() : "";
  const dateIso = typeof r.dateIso === "string" ? r.dateIso : "";
  if (!type || !amountPoisha || !description || !category || !/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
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
    currency: "BDT",
    description,
    category,
    dateIso,
    createdAtEpochMs:
      typeof r.createdAtEpochMs === "number" ? r.createdAtEpochMs : Date.now(),
    updatedAtEpochMs:
      typeof r.updatedAtEpochMs === "number" ? r.updatedAtEpochMs : Date.now(),
  };
}

function migrateV1ToV2(v1: Record<string, unknown>, nowMs: number): LedgerStorageSchema {
  const base = createDefaultLedger(nowMs);
  const startingBalancePoisha =
    typeof v1.startingBalancePoisha === "number" &&
    Number.isInteger(v1.startingBalancePoisha) &&
    v1.startingBalancePoisha >= 0
      ? v1.startingBalancePoisha
      : typeof v1.openingBalancePoisha === "number" &&
          Number.isInteger(v1.openingBalancePoisha) &&
          v1.openingBalancePoisha >= 0
        ? v1.openingBalancePoisha
        : 0;

  const rawTxs = Array.isArray(v1.transactions) ? v1.transactions : [];
  const transactions = rawTxs
    .map(normalizeTransaction)
    .filter((tx): tx is TransactionRecord => tx !== null);

  return {
    ...base,
    hasCompletedSetup:
      typeof v1.hasCompletedSetup === "boolean"
        ? v1.hasCompletedSetup
        : transactions.length > 0 || startingBalancePoisha > 0,
    profileName:
      typeof v1.profileName === "string" ? v1.profileName.slice(0, 40) : "",
    darkModeEnabled: Boolean(v1.darkModeEnabled),
    accounts: [
      {
        ...base.accounts[0],
        startingBalancePoisha,
      },
    ],
    transactions,
    customExpenseCategories: Array.isArray(v1.customExpenseCategories)
      ? v1.customExpenseCategories.filter((c): c is string => typeof c === "string")
      : [],
    customIncomeCategories: Array.isArray(v1.customIncomeCategories)
      ? v1.customIncomeCategories.filter((c): c is string => typeof c === "string")
      : [],
  };
}

function validateAndHydrateV2(
  parsed: Record<string, unknown>,
  nowMs: number,
): LedgerStorageSchema | null {
  if (parsed.schemaVersion !== 2) return null;
  const base = createDefaultLedger(nowMs);

  const rawAccounts = Array.isArray(parsed.accounts) ? parsed.accounts : [];
  const firstAcc = rawAccounts[0] as Record<string, unknown> | undefined;
  const startingBalancePoisha =
    firstAcc &&
    typeof firstAcc.startingBalancePoisha === "number" &&
    Number.isInteger(firstAcc.startingBalancePoisha) &&
    firstAcc.startingBalancePoisha >= 0
      ? firstAcc.startingBalancePoisha
      : 0;

  const rawTxs = Array.isArray(parsed.transactions) ? parsed.transactions : [];
  const transactions = rawTxs
    .map(normalizeTransaction)
    .filter((tx): tx is TransactionRecord => tx !== null);

  return {
    schemaVersion: 2,
    hasCompletedSetup: Boolean(parsed.hasCompletedSetup),
    activeAccountId:
      typeof parsed.activeAccountId === "string" && parsed.activeAccountId
        ? parsed.activeAccountId
        : DEFAULT_ACCOUNT_ID,
    profileName:
      typeof parsed.profileName === "string"
        ? parsed.profileName.slice(0, 40)
        : "",
    darkModeEnabled: Boolean(parsed.darkModeEnabled),
    accounts: [
      {
        id:
          firstAcc && typeof firstAcc.id === "string" && firstAcc.id
            ? firstAcc.id
            : DEFAULT_ACCOUNT_ID,
        name:
          firstAcc && typeof firstAcc.name === "string" && firstAcc.name
            ? firstAcc.name
            : DEFAULT_ACCOUNT_NAME,
        currency: "BDT",
        startingBalancePoisha,
        createdAtEpochMs:
          firstAcc && typeof firstAcc.createdAtEpochMs === "number"
            ? firstAcc.createdAtEpochMs
            : nowMs,
      },
    ],
    transactions,
    customExpenseCategories: Array.isArray(parsed.customExpenseCategories)
      ? parsed.customExpenseCategories.filter((c): c is string => typeof c === "string")
      : [],
    customIncomeCategories: Array.isArray(parsed.customIncomeCategories)
      ? parsed.customIncomeCategories.filter((c): c is string => typeof c === "string")
      : [],
    goals: Array.isArray(parsed.goals) ? [] : [],
  };
}

export interface LoadLedgerResult {
  ledger: LedgerStorageSchema;
  recoveredFromCorrupt: boolean;
  backupKey: string | null;
  migratedFromV1: boolean;
}

export function loadLedger(
  storage: StorageLike | null,
  nowMs: number = Date.now(),
): LoadLedgerResult {
  if (!storage) {
    return {
      ledger: createDefaultLedger(nowMs),
      recoveredFromCorrupt: false,
      backupKey: null,
      migratedFromV1: false,
    };
  }

  const rawV2 = storage.getItem(LEDGER_STORAGE_KEY_V2);
  if (rawV2 !== null) {
    try {
      const parsed = JSON.parse(rawV2);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const hydrated = validateAndHydrateV2(
          parsed as Record<string, unknown>,
          nowMs,
        );
        if (hydrated) {
          return {
            ledger: hydrated,
            recoveredFromCorrupt: false,
            backupKey: null,
            migratedFromV1: false,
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
        recoveredFromCorrupt: true,
        backupKey,
        migratedFromV1: false,
      };
    }
  }

  const rawV1 = storage.getItem(LEDGER_STORAGE_KEY_V1);
  if (rawV1 !== null) {
    try {
      const parsed = JSON.parse(rawV1);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Invalid v1 schema");
      }
      const migrated = migrateV1ToV2(parsed as Record<string, unknown>, nowMs);
      storage.setItem(LEDGER_STORAGE_KEY_V2, JSON.stringify(migrated));
      return {
        ledger: migrated,
        recoveredFromCorrupt: false,
        backupKey: null,
        migratedFromV1: true,
      };
    } catch {
      const backupKey = `${CORRUPT_BACKUP_PREFIX}${nowMs}`;
      storage.setItem(backupKey, rawV1);
      storage.removeItem(LEDGER_STORAGE_KEY_V1);
      const fresh = createDefaultLedger(nowMs);
      storage.setItem(LEDGER_STORAGE_KEY_V2, JSON.stringify(fresh));
      return {
        ledger: fresh,
        recoveredFromCorrupt: true,
        backupKey,
        migratedFromV1: false,
      };
    }
  }

  const fresh = createDefaultLedger(nowMs);
  return {
    ledger: fresh,
    recoveredFromCorrupt: false,
    backupKey: null,
    migratedFromV1: false,
  };
}

export function saveLedger(
  storage: StorageLike | null,
  ledger: LedgerStorageSchema,
): void {
  if (!storage) return;
  storage.setItem(LEDGER_STORAGE_KEY_V2, JSON.stringify(ledger));
}

export function generateId(prefix: string = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Tracks submissionToken UUIDs to prevent duplicate submissions on double-clicks.
 */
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
