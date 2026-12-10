import {
  AccountRecord,
  CurrencyExchangeRecord,
  GoalHistoryEvent,
  LedgerStorageSchema,
  SavingsGoalStub,
  TransactionRecord,
  TransferRecord,
} from "./types/ledger";

/**
 * Synchronized constraints derived directly from firebase-blueprint.json.
 * Every outgoing Firestore payload passes through these guards before write.
 */
export const BLUEPRINT_LIMITS = {
  ID_MIN_LENGTH: 1,
  ID_MAX_LENGTH: 128,
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  DATE_ISO_MIN_LENGTH: 10,
  DATE_ISO_MAX_LENGTH: 10,
  DATE_ISO_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  PROFILE_NAME_MAX_LENGTH: 40,
  CATEGORY_NAME_MAX_LENGTH: 40,
  CATEGORY_ARRAY_MAX_LENGTH: 50,
  ACCOUNT_NAME_MAX_LENGTH: 60,
  ACCOUNT_DESC_MAX_LENGTH: 240,
  TX_DESCRIPTION_MAX_LENGTH: 120,
  TX_CATEGORY_MAX_LENGTH: 40,
  TRANSFER_DESC_MAX_LENGTH: 200,
  GOAL_NAME_MAX_LENGTH: 80,
  GOAL_DESC_MAX_LENGTH: 240,
} as const;

export function assertValidBlueprintId(value: string, label: string): string {
  const trimmed = value.trim();
  if (
    trimmed.length < BLUEPRINT_LIMITS.ID_MIN_LENGTH ||
    trimmed.length > BLUEPRINT_LIMITS.ID_MAX_LENGTH ||
    !BLUEPRINT_LIMITS.ID_PATTERN.test(trimmed)
  ) {
    throw new Error(`Invalid ${label}: must match blueprint ID pattern.`);
  }
  return trimmed;
}

export function assertValidDateIso(value: string, label: string): string {
  const trimmed = value.trim();
  if (
    trimmed.length !== BLUEPRINT_LIMITS.DATE_ISO_MAX_LENGTH ||
    !BLUEPRINT_LIMITS.DATE_ISO_PATTERN.test(trimmed)
  ) {
    throw new Error(`Invalid ${label}: must match YYYY-MM-DD.`);
  }
  return trimmed;
}

export function sanitizeCategories(categories: string[]): string[] {
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const raw of categories) {
    const trimmed = raw.trim().slice(0, BLUEPRINT_LIMITS.CATEGORY_NAME_MAX_LENGTH);
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      clean.push(trimmed);
      if (clean.length >= BLUEPRINT_LIMITS.CATEGORY_ARRAY_MAX_LENGTH) break;
    }
  }
  return clean;
}

export function buildWorkspaceWriteFields(
  ledger: LedgerStorageSchema,
  ownerId: string,
) {
  return {
    ownerId: assertValidBlueprintId(ownerId, "ownerId"),
    schemaVersion: 3 as const,
    hasCompletedSetup: Boolean(ledger.hasCompletedSetup),
    activeAccountId: assertValidBlueprintId(
      ledger.activeAccountId || ledger.accounts[0]?.id || "acc_primary_bdt",
      "activeAccountId",
    ),
    profileName: (ledger.profileName ?? "")
      .trim()
      .slice(0, BLUEPRINT_LIMITS.PROFILE_NAME_MAX_LENGTH),
    darkModeEnabled: Boolean(ledger.darkModeEnabled),
    customExpenseCategories: sanitizeCategories(
      ledger.customExpenseCategories ?? [],
    ),
    customIncomeCategories: sanitizeCategories(
      ledger.customIncomeCategories ?? [],
    ),
  };
}

export function buildAccountWriteFields(
  acc: AccountRecord,
  ownerId: string,
) {
  const cleanId = assertValidBlueprintId(acc.id, "account.id");
  const cleanOwnerId = assertValidBlueprintId(ownerId, "ownerId");
  const name = acc.name
    .trim()
    .slice(0, BLUEPRINT_LIMITS.ACCOUNT_NAME_MAX_LENGTH);
  if (!name) {
    throw new Error("Account name is required.");
  }
  const startingBalance = Math.max(
    0,
    Math.trunc(acc.startingBalanceMinorUnits ?? acc.startingBalancePoisha ?? 0),
  );
  const desc = acc.description
    ?.trim()
    .slice(0, BLUEPRINT_LIMITS.ACCOUNT_DESC_MAX_LENGTH);

  const payload: Record<string, unknown> = {
    id: cleanId,
    ownerId: cleanOwnerId,
    name,
    currency: acc.currency,
    accountType: acc.accountType ?? "Bank account",
    startingBalancePoisha: startingBalance,
    startingBalanceMinorUnits: startingBalance,
    archived: Boolean(acc.archived),
    createdAtEpochMs: Math.max(0, Math.trunc(acc.createdAtEpochMs)),
    updatedAtEpochMs: Math.max(
      0,
      Math.trunc(acc.updatedAtEpochMs ?? acc.createdAtEpochMs),
    ),
  };
  if (desc) {
    payload.description = desc;
  }
  return payload;
}

export function buildTransactionWriteFields(
  tx: TransactionRecord,
  ownerId: string,
) {
  const cleanId = assertValidBlueprintId(tx.id, "transaction.id");
  const cleanOwnerId = assertValidBlueprintId(ownerId, "ownerId");
  const cleanAccountId = assertValidBlueprintId(
    tx.accountId,
    "transaction.accountId",
  );
  const description = tx.description
    .trim()
    .slice(0, BLUEPRINT_LIMITS.TX_DESCRIPTION_MAX_LENGTH);
  const category = tx.category
    .trim()
    .slice(0, BLUEPRINT_LIMITS.TX_CATEGORY_MAX_LENGTH);
  const amountPoisha = Math.trunc(tx.amountPoisha);
  if (!description || !category || amountPoisha <= 0) {
    throw new Error("Transaction requires valid amount, description, and category.");
  }

  return {
    id: cleanId,
    ownerId: cleanOwnerId,
    accountId: cleanAccountId,
    type: tx.type,
    amountPoisha,
    currency: tx.currency,
    description,
    category,
    dateIso: assertValidDateIso(tx.dateIso, "transaction.dateIso"),
    createdAtEpochMs: Math.max(0, Math.trunc(tx.createdAtEpochMs)),
    updatedAtEpochMs: Math.max(0, Math.trunc(tx.updatedAtEpochMs)),
  };
}

export function buildTransferWriteFields(
  transfer: TransferRecord,
  ownerId: string,
) {
  const cleanId = assertValidBlueprintId(transfer.id, "transfer.id");
  const cleanOwnerId = assertValidBlueprintId(ownerId, "ownerId");
  const sourceAccountId = assertValidBlueprintId(
    transfer.sourceAccountId,
    "transfer.sourceAccountId",
  );
  const destinationAccountId = assertValidBlueprintId(
    transfer.destinationAccountId,
    "transfer.destinationAccountId",
  );
  if (sourceAccountId === destinationAccountId) {
    throw new Error("Transfer source and destination accounts must differ.");
  }
  const amountMinorUnits = Math.trunc(transfer.amountMinorUnits);
  if (amountMinorUnits <= 0) {
    throw new Error("Transfer amount must be positive.");
  }
  const desc = transfer.description
    ?.trim()
    .slice(0, BLUEPRINT_LIMITS.TRANSFER_DESC_MAX_LENGTH);

  const payload: Record<string, unknown> = {
    id: cleanId,
    ownerId: cleanOwnerId,
    sourceAccountId,
    destinationAccountId,
    currency: transfer.currency,
    amountMinorUnits,
    dateIso: assertValidDateIso(transfer.dateIso, "transfer.dateIso"),
    createdAtEpochMs: Math.max(0, Math.trunc(transfer.createdAtEpochMs)),
  };
  if (desc) {
    payload.description = desc;
  }
  return payload;
}

export function buildExchangeWriteFields(
  exchange: CurrencyExchangeRecord,
  ownerId: string,
) {
  const cleanId = assertValidBlueprintId(exchange.id, "exchange.id");
  const cleanOwnerId = assertValidBlueprintId(ownerId, "ownerId");
  const sourceAccountId = assertValidBlueprintId(
    exchange.sourceAccountId,
    "exchange.sourceAccountId",
  );
  const destinationAccountId = assertValidBlueprintId(
    exchange.destinationAccountId,
    "exchange.destinationAccountId",
  );
  if (sourceAccountId === destinationAccountId) {
    throw new Error("Exchange source and destination accounts must differ.");
  }
  const sourceAmountMinorUnits = Math.trunc(exchange.sourceAmountMinorUnits);
  const destinationAmountMinorUnits = Math.trunc(
    exchange.destinationAmountMinorUnits,
  );
  if (
    sourceAmountMinorUnits <= 0 ||
    destinationAmountMinorUnits <= 0 ||
    !(exchange.exchangeRate > 0)
  ) {
    throw new Error("Exchange amounts and rate must be positive.");
  }

  const payload: Record<string, unknown> = {
    id: cleanId,
    ownerId: cleanOwnerId,
    sourceAccountId,
    destinationAccountId,
    sourceCurrency: exchange.sourceCurrency,
    destinationCurrency: exchange.destinationCurrency,
    sourceAmountMinorUnits,
    destinationAmountMinorUnits,
    exchangeRate: exchange.exchangeRate,
    dateIso: assertValidDateIso(exchange.dateIso, "exchange.dateIso"),
    createdAtEpochMs: Math.max(0, Math.trunc(exchange.createdAtEpochMs)),
  };
  if (
    typeof exchange.feeMinorUnits === "number" &&
    exchange.feeMinorUnits >= 0
  ) {
    payload.feeMinorUnits = Math.trunc(exchange.feeMinorUnits);
  }
  return payload;
}

export function buildSavingsGoalWriteFields(
  goal: SavingsGoalStub,
  ownerId: string,
) {
  const cleanId = assertValidBlueprintId(goal.id, "goal.id");
  const cleanOwnerId = assertValidBlueprintId(ownerId, "ownerId");
  const name = goal.name.trim().slice(0, BLUEPRINT_LIMITS.GOAL_NAME_MAX_LENGTH);
  const category = (goal.category || "Personal")
    .trim()
    .slice(0, BLUEPRINT_LIMITS.CATEGORY_NAME_MAX_LENGTH);
  const targetMinorUnits = Math.trunc(goal.targetMinorUnits);
  const allocatedMinorUnits = Math.max(0, Math.trunc(goal.allocatedMinorUnits));
  if (!name || !category || targetMinorUnits <= 0) {
    throw new Error("Goal requires valid name, category, and positive target.");
  }

  const payload: Record<string, unknown> = {
    id: cleanId,
    ownerId: cleanOwnerId,
    name,
    targetMinorUnits,
    allocatedMinorUnits,
    currency: goal.currency,
    category,
    status: goal.status,
    createdAtEpochMs: Math.max(0, Math.trunc(goal.createdAtEpochMs)),
    updatedAtEpochMs: Math.max(0, Math.trunc(goal.updatedAtEpochMs)),
  };
  if (goal.accountId) {
    payload.accountId = assertValidBlueprintId(goal.accountId, "goal.accountId");
  }
  const desc = goal.description
    ?.trim()
    .slice(0, BLUEPRINT_LIMITS.GOAL_DESC_MAX_LENGTH);
  if (desc) {
    payload.description = desc;
  }
  if (goal.targetDateIso) {
    payload.targetDateIso = assertValidDateIso(
      goal.targetDateIso,
      "goal.targetDateIso",
    );
  }
  return payload;
}

export function buildGoalHistoryWriteFields(
  event: GoalHistoryEvent,
  ownerId: string,
) {
  const cleanId = assertValidBlueprintId(event.id, "goalHistory.id");
  const cleanOwnerId = assertValidBlueprintId(ownerId, "ownerId");
  const cleanGoalId = assertValidBlueprintId(event.goalId, "goalHistory.goalId");
  const goalName = (event.goalName || "Goal")
    .trim()
    .slice(0, BLUEPRINT_LIMITS.GOAL_NAME_MAX_LENGTH);

  const payload: Record<string, unknown> = {
    id: cleanId,
    ownerId: cleanOwnerId,
    goalId: cleanGoalId,
    goalName,
    actionType: event.actionType,
    timestampEpochMs: Math.max(0, Math.trunc(event.timestampEpochMs)),
    dateIso: assertValidDateIso(event.dateIso, "goalHistory.dateIso"),
  };
  if (typeof event.amountPoisha === "number" && event.amountPoisha >= 0) {
    payload.amountPoisha = Math.trunc(event.amountPoisha);
  }
  return payload;
}
