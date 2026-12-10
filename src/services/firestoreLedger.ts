import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { OperationType, db, handleFirestoreError } from "../firebase";
import {
  BLUEPRINT_LIMITS,
  buildAccountWriteFields,
  buildExchangeWriteFields,
  buildGoalHistoryWriteFields,
  buildSavingsGoalWriteFields,
  buildTransactionWriteFields,
  buildTransferWriteFields,
  buildWorkspaceWriteFields,
  sanitizeCategories,
} from "../firebaseValidation";
import {
  AccountRecord,
  CurrencyExchangeRecord,
  DEFAULT_ACCOUNT_ID,
  GoalHistoryEvent,
  GoalStatus,
  LedgerStorageSchema,
  SavingsGoalStub,
  TransactionRecord,
  TransferRecord,
} from "../types/ledger";
import { createDefaultLedger } from "../utils/storage";

const bootstrapInFlight = new Map<string, Promise<void>>();

async function awaitBootstrap(uid: string): Promise<void> {
  const pending = bootstrapInFlight.get(uid);
  if (pending) {
    await pending;
  }
}

export async function ensureUserWorkspaceBootstrapped(
  uid: string,
  localSnapshot: LedgerStorageSchema,
  displayNameHint?: string | null,
): Promise<void> {
  const existingPromise = bootstrapInFlight.get(uid);
  if (existingPromise) {
    return existingPromise;
  }

  const run = (async () => {
    const workspacePath = `users/${uid}`;
    const workspaceRef = doc(db, "users", uid);
    let snap;
    try {
      snap = await getDoc(workspaceRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, workspacePath);
    }

    if (snap.exists()) {
      return;
    }

    const base = createDefaultLedger();
    const accountsToSeed =
      localSnapshot.accounts.length > 0 ? localSnapshot.accounts : base.accounts;

    const seededLedger: LedgerStorageSchema = {
      ...localSnapshot,
      profileName:
        localSnapshot.profileName.trim() ||
        (displayNameHint ?? "").trim().slice(0, BLUEPRINT_LIMITS.PROFILE_NAME_MAX_LENGTH),
      accounts: accountsToSeed,
      activeAccountId:
        accountsToSeed.some((a) => a.id === localSnapshot.activeAccountId)
          ? localSnapshot.activeAccountId
          : accountsToSeed[0].id,
    };

    const ops: Array<{
      ref: ReturnType<typeof doc>;
      data: Record<string, unknown>;
    }> = [];

    // Ensure accounts are included alongside workspace doc so existsAfter(accounts/activeAccountId) passes
    for (const acc of seededLedger.accounts) {
      ops.push({
        ref: doc(db, "users", uid, "accounts", acc.id),
        data: {
          ...buildAccountWriteFields(acc, uid),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }

    ops.push({
      ref: workspaceRef,
      data: {
        ...buildWorkspaceWriteFields(seededLedger, uid),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    });

    for (const tx of seededLedger.transactions.slice(0, 200)) {
      const normalizedTx = seededLedger.accounts.some((a) => a.id === tx.accountId)
        ? tx
        : { ...tx, accountId: seededLedger.accounts[0].id };
      ops.push({
        ref: doc(db, "users", uid, "transactions", normalizedTx.id),
        data: {
          ...buildTransactionWriteFields(normalizedTx, uid),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }

    for (const tr of (seededLedger.transfers ?? []).slice(0, 50)) {
      if (
        seededLedger.accounts.some((a) => a.id === tr.sourceAccountId) &&
        seededLedger.accounts.some((a) => a.id === tr.destinationAccountId) &&
        tr.sourceAccountId !== tr.destinationAccountId
      ) {
        ops.push({
          ref: doc(db, "users", uid, "transfers", tr.id),
          data: {
            ...buildTransferWriteFields(tr, uid),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
        });
      }
    }

    for (const ex of (seededLedger.currencyExchanges ?? []).slice(0, 50)) {
      if (
        seededLedger.accounts.some((a) => a.id === ex.sourceAccountId) &&
        seededLedger.accounts.some((a) => a.id === ex.destinationAccountId) &&
        ex.sourceAccountId !== ex.destinationAccountId
      ) {
        ops.push({
          ref: doc(db, "users", uid, "currencyExchanges", ex.id),
          data: {
            ...buildExchangeWriteFields(ex, uid),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
        });
      }
    }

    for (const goal of seededLedger.goals.slice(0, 50)) {
      ops.push({
        ref: doc(db, "users", uid, "goals", goal.id),
        data: {
          ...buildSavingsGoalWriteFields(goal, uid),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
    }

    for (const ev of (seededLedger.goalHistory ?? []).slice(0, 50)) {
      ops.push({
        ref: doc(db, "users", uid, "goalHistory", ev.id),
        data: {
          ...buildGoalHistoryWriteFields(ev, uid),
          createdAt: serverTimestamp(),
        },
      });
    }

    const CHUNK_SIZE = 400;
    try {
      for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
        const batch = writeBatch(db);
        const chunk = ops.slice(i, i + CHUNK_SIZE);
        for (const item of chunk) {
          batch.set(item.ref, item.data);
        }
        await batch.commit();
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, workspacePath);
    }
  })();

  bootstrapInFlight.set(uid, run);
  try {
    await run;
  } finally {
    bootstrapInFlight.delete(uid);
  }
}

export function subscribeToCloudLedger(
  uid: string,
  onSyncLedger: (ledger: LedgerStorageSchema) => void,
  onSyncError: (err: Error) => void,
): () => void {
  let cancelled = false;

  const state: {
    workspace: Record<string, unknown> | null;
    accounts: AccountRecord[] | null;
    transactions: TransactionRecord[] | null;
    transfers: TransferRecord[] | null;
    currencyExchanges: CurrencyExchangeRecord[] | null;
    goals: SavingsGoalStub[] | null;
    goalHistory: GoalHistoryEvent[] | null;
  } = {
    workspace: null,
    accounts: null,
    transactions: null,
    transfers: null,
    currencyExchanges: null,
    goals: null,
    goalHistory: null,
  };

  const emitIfReady = () => {
    if (
      cancelled ||
      !state.workspace ||
      state.accounts === null ||
      state.transactions === null ||
      state.transfers === null ||
      state.currencyExchanges === null ||
      state.goals === null ||
      state.goalHistory === null
    ) {
      return;
    }

    const base = createDefaultLedger();
    const finalAccounts =
      state.accounts.length > 0 ? state.accounts : base.accounts;
    const rawActiveAccountId =
      typeof state.workspace.activeAccountId === "string"
        ? state.workspace.activeAccountId
        : DEFAULT_ACCOUNT_ID;
    const activeAccountId = finalAccounts.some(
      (a) => a.id === rawActiveAccountId,
    )
      ? rawActiveAccountId
      : finalAccounts[0].id;

    onSyncLedger({
      schemaVersion: 3,
      hasCompletedSetup: Boolean(state.workspace.hasCompletedSetup),
      activeAccountId,
      profileName:
        typeof state.workspace.profileName === "string"
          ? state.workspace.profileName
          : "",
      darkModeEnabled: Boolean(state.workspace.darkModeEnabled),
      accounts: [...finalAccounts].sort(
        (a, b) => a.createdAtEpochMs - b.createdAtEpochMs,
      ),
      transactions: [...state.transactions].sort(
        (a, b) => b.createdAtEpochMs - a.createdAtEpochMs,
      ),
      transfers: [...state.transfers].sort(
        (a, b) => b.createdAtEpochMs - a.createdAtEpochMs,
      ),
      currencyExchanges: [...state.currencyExchanges].sort(
        (a, b) => b.createdAtEpochMs - a.createdAtEpochMs,
      ),
      customExpenseCategories: Array.isArray(
        state.workspace.customExpenseCategories,
      )
        ? (state.workspace.customExpenseCategories as string[])
        : [],
      customIncomeCategories: Array.isArray(
        state.workspace.customIncomeCategories,
      )
        ? (state.workspace.customIncomeCategories as string[])
        : [],
      goals: [...state.goals].sort(
        (a, b) => a.createdAtEpochMs - b.createdAtEpochMs,
      ),
      goalHistory: [...state.goalHistory].sort(
        (a, b) => b.timestampEpochMs - a.timestampEpochMs,
      ),
    });
  };

  const reportError = (
    err: unknown,
    operationType: OperationType,
    path: string,
  ) => {
    try {
      handleFirestoreError(err, operationType, path);
    } catch (wrapped) {
      if (!cancelled) {
        onSyncError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  };

  const unsubs: Array<() => void> = [];

  const wsPath = `users/${uid}`;
  unsubs.push(
    onSnapshot(
      doc(db, "users", uid),
      (snap) => {
        if (snap.exists()) {
          state.workspace = snap.data() as Record<string, unknown>;
          emitIfReady();
        }
      },
      (err) => reportError(err, OperationType.GET, wsPath),
    ),
  );

  const accountsPath = `users/${uid}/accounts`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, "users", uid, "accounts"),
        where("ownerId", "==", uid),
        limit(100),
      ),
      (snap) => {
        state.accounts = snap.docs.map((d) => d.data() as AccountRecord);
        emitIfReady();
      },
      (err) => reportError(err, OperationType.LIST, accountsPath),
    ),
  );

  const txPath = `users/${uid}/transactions`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, "users", uid, "transactions"),
        where("ownerId", "==", uid),
        limit(500),
      ),
      (snap) => {
        state.transactions = snap.docs.map((d) => d.data() as TransactionRecord);
        emitIfReady();
      },
      (err) => reportError(err, OperationType.LIST, txPath),
    ),
  );

  const trPath = `users/${uid}/transfers`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, "users", uid, "transfers"),
        where("ownerId", "==", uid),
        limit(250),
      ),
      (snap) => {
        state.transfers = snap.docs.map((d) => d.data() as TransferRecord);
        emitIfReady();
      },
      (err) => reportError(err, OperationType.LIST, trPath),
    ),
  );

  const exPath = `users/${uid}/currencyExchanges`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, "users", uid, "currencyExchanges"),
        where("ownerId", "==", uid),
        limit(250),
      ),
      (snap) => {
        state.currencyExchanges = snap.docs.map(
          (d) => d.data() as CurrencyExchangeRecord,
        );
        emitIfReady();
      },
      (err) => reportError(err, OperationType.LIST, exPath),
    ),
  );

  const goalsPath = `users/${uid}/goals`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, "users", uid, "goals"),
        where("ownerId", "==", uid),
        limit(100),
      ),
      (snap) => {
        state.goals = snap.docs.map((d) => d.data() as SavingsGoalStub);
        emitIfReady();
      },
      (err) => reportError(err, OperationType.LIST, goalsPath),
    ),
  );

  const historyPath = `users/${uid}/goalHistory`;
  unsubs.push(
    onSnapshot(
      query(
        collection(db, "users", uid, "goalHistory"),
        where("ownerId", "==", uid),
        limit(250),
      ),
      (snap) => {
        state.goalHistory = snap.docs.map((d) => d.data() as GoalHistoryEvent);
        emitIfReady();
      },
      (err) => reportError(err, OperationType.LIST, historyPath),
    ),
  );

  return () => {
    cancelled = true;
    for (const unsub of unsubs) {
      unsub();
    }
  };
}

export async function cloudUpdateWorkspace(
  uid: string,
  updates: Partial<{
    hasCompletedSetup: boolean;
    activeAccountId: string;
    profileName: string;
    darkModeEnabled: boolean;
    customExpenseCategories: string[];
    customIncomeCategories: string[];
  }>,
): Promise<void> {
  await awaitBootstrap(uid);
  const path = `users/${uid}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (updates.hasCompletedSetup !== undefined) {
    payload.hasCompletedSetup = Boolean(updates.hasCompletedSetup);
  }
  if (updates.activeAccountId !== undefined) {
    payload.activeAccountId = updates.activeAccountId;
  }
  if (updates.profileName !== undefined) {
    payload.profileName = updates.profileName
      .trim()
      .slice(0, BLUEPRINT_LIMITS.PROFILE_NAME_MAX_LENGTH);
  }
  if (updates.darkModeEnabled !== undefined) {
    payload.darkModeEnabled = Boolean(updates.darkModeEnabled);
  }
  if (updates.customExpenseCategories !== undefined) {
    payload.customExpenseCategories = sanitizeCategories(
      updates.customExpenseCategories,
    );
  }
  if (updates.customIncomeCategories !== undefined) {
    payload.customIncomeCategories = sanitizeCategories(
      updates.customIncomeCategories,
    );
  }

  try {
    await updateDoc(doc(db, "users", uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudCompleteOnboarding(
  uid: string,
  profileName: string,
  primaryAccountId: string,
  startingBalancePoisha: number,
  updatedAtEpochMs: number,
): Promise<void> {
  await awaitBootstrap(uid);
  const path = `users/${uid}`;
  const cleanBalance = Math.max(0, Math.trunc(startingBalancePoisha));
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, "users", uid), {
      hasCompletedSetup: true,
      profileName: profileName
        .trim()
        .slice(0, BLUEPRINT_LIMITS.PROFILE_NAME_MAX_LENGTH),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, "users", uid, "accounts", primaryAccountId), {
      startingBalancePoisha: cleanBalance,
      startingBalanceMinorUnits: cleanBalance,
      updatedAtEpochMs: Math.trunc(updatedAtEpochMs),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudSaveStartingBalance(
  uid: string,
  accountId: string,
  poisha: number,
  updatedAtEpochMs: number,
): Promise<void> {
  await awaitBootstrap(uid);
  const path = `users/${uid}/accounts/${accountId}`;
  const cleanBalance = Math.max(0, Math.trunc(poisha));
  try {
    await updateDoc(doc(db, "users", uid, "accounts", accountId), {
      startingBalancePoisha: cleanBalance,
      startingBalanceMinorUnits: cleanBalance,
      updatedAtEpochMs: Math.trunc(updatedAtEpochMs),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudSaveTransaction(
  uid: string,
  tx: TransactionRecord,
  isEdit: boolean,
  workspacePatch?: Partial<{
    hasCompletedSetup: boolean;
    customExpenseCategories: string[];
    customIncomeCategories: string[];
  }>,
): Promise<void> {
  await awaitBootstrap(uid);
  const path = `users/${uid}/transactions/${tx.id}`;
  const validated = buildTransactionWriteFields(tx, uid);

  try {
    const batch = writeBatch(db);
    const txRef = doc(db, "users", uid, "transactions", tx.id);

    if (isEdit) {
      batch.update(txRef, {
        accountId: validated.accountId,
        currency: validated.currency,
        type: validated.type,
        amountPoisha: validated.amountPoisha,
        description: validated.description,
        category: validated.category,
        dateIso: validated.dateIso,
        updatedAtEpochMs: validated.updatedAtEpochMs,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(txRef, {
        ...validated,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (workspacePatch && Object.keys(workspacePatch).length > 0) {
      const wsPayload: Record<string, unknown> = {
        updatedAt: serverTimestamp(),
      };
      if (workspacePatch.hasCompletedSetup !== undefined) {
        wsPayload.hasCompletedSetup = Boolean(workspacePatch.hasCompletedSetup);
      }
      if (workspacePatch.customExpenseCategories !== undefined) {
        wsPayload.customExpenseCategories = sanitizeCategories(
          workspacePatch.customExpenseCategories,
        );
      }
      if (workspacePatch.customIncomeCategories !== undefined) {
        wsPayload.customIncomeCategories = sanitizeCategories(
          workspacePatch.customIncomeCategories,
        );
      }
      batch.update(doc(db, "users", uid), wsPayload);
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      isEdit ? OperationType.UPDATE : OperationType.CREATE,
      path,
    );
  }
}

export async function cloudDeleteTransaction(
  uid: string,
  txId: string,
): Promise<void> {
  await awaitBootstrap(uid);
  const path = `users/${uid}/transactions/${txId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "transactions", txId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function cloudCreateAccount(
  uid: string,
  account: AccountRecord,
  markSetupComplete: boolean,
): Promise<void> {
  await awaitBootstrap(uid);
  const path = `users/${uid}/accounts/${account.id}`;
  const validated = buildAccountWriteFields(account, uid);
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, "users", uid, "accounts", account.id), {
      ...validated,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (markSetupComplete) {
      batch.update(doc(db, "users", uid), {
        hasCompletedSetup: true,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudToggleArchiveAccount(
  uid: string,
  accountId: string,
  archived: boolean,
  updatedAtEpochMs: number,
  nextActiveAccountId?: string,
): Promise<void> {
  await awaitBootstrap(uid);
  const path = `users/${uid}/accounts/${accountId}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, "users", uid, "accounts", accountId), {
      archived: Boolean(archived),
      updatedAtEpochMs: Math.trunc(updatedAtEpochMs),
      updatedAt: serverTimestamp(),
    });
    if (nextActiveAccountId) {
      batch.update(doc(db, "users", uid), {
        activeAccountId: nextActiveAccountId,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudRecordTransfer(
  uid: string,
  transfer: TransferRecord,
): Promise<void> {
  await awaitBootstrap(uid);
  const path = `users/${uid}/transfers/${transfer.id}`;
  const validated = buildTransferWriteFields(transfer, uid);
  try {
    await setDoc(doc(db, "users", uid, "transfers", transfer.id), {
      ...validated,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudRecordExchange(
  uid: string,
  exchange: CurrencyExchangeRecord,
): Promise<void> {
  await awaitBootstrap(uid);
  const path = `users/${uid}/currencyExchanges/${exchange.id}`;
  const validated = buildExchangeWriteFields(exchange, uid);
  try {
    await setDoc(doc(db, "users", uid, "currencyExchanges", exchange.id), {
      ...validated,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudCreateGoal(
  uid: string,
  goal: SavingsGoalStub,
  historyEvent: GoalHistoryEvent,
): Promise<void> {
  await awaitBootstrap(uid);
  const path = `users/${uid}/goals/${goal.id}`;
  const validatedGoal = buildSavingsGoalWriteFields(goal, uid);
  const validatedHistory = buildGoalHistoryWriteFields(historyEvent, uid);
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, "users", uid, "goals", goal.id), {
      ...validatedGoal,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, "users", uid, "goalHistory", historyEvent.id), {
      ...validatedHistory,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function cloudEditGoal(
  uid: string,
  goal: SavingsGoalStub,
  historyEvent: GoalHistoryEvent,
): Promise<void> {
  await awaitBootstrap(uid);
  const path = `users/${uid}/goals/${goal.id}`;
  const validatedGoal = buildSavingsGoalWriteFields(goal, uid);
  const validatedHistory = buildGoalHistoryWriteFields(historyEvent, uid);
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, "users", uid, "goals", goal.id), {
      name: validatedGoal.name,
      targetMinorUnits: validatedGoal.targetMinorUnits,
      category: validatedGoal.category,
      status: validatedGoal.status,
      targetDateIso:
        validatedGoal.targetDateIso !== undefined
          ? validatedGoal.targetDateIso
          : deleteField(),
      description:
        validatedGoal.description !== undefined
          ? validatedGoal.description
          : deleteField(),
      updatedAtEpochMs: validatedGoal.updatedAtEpochMs,
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, "users", uid, "goalHistory", historyEvent.id), {
      ...validatedHistory,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudUpdateGoalAllocation(
  uid: string,
  goalId: string,
  allocatedMinorUnits: number,
  status: GoalStatus,
  updatedAtEpochMs: number,
  historyEvent: GoalHistoryEvent,
): Promise<void> {
  await awaitBootstrap(uid);
  const path = `users/${uid}/goals/${goalId}`;
  const validatedHistory = buildGoalHistoryWriteFields(historyEvent, uid);
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, "users", uid, "goals", goalId), {
      allocatedMinorUnits: Math.max(0, Math.trunc(allocatedMinorUnits)),
      status,
      updatedAtEpochMs: Math.trunc(updatedAtEpochMs),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, "users", uid, "goalHistory", historyEvent.id), {
      ...validatedHistory,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudUpdateGoalStatus(
  uid: string,
  goalId: string,
  status: GoalStatus,
  updatedAtEpochMs: number,
  historyEvent: GoalHistoryEvent,
): Promise<void> {
  await awaitBootstrap(uid);
  const path = `users/${uid}/goals/${goalId}`;
  const validatedHistory = buildGoalHistoryWriteFields(historyEvent, uid);
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, "users", uid, "goals", goalId), {
      status,
      updatedAtEpochMs: Math.trunc(updatedAtEpochMs),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, "users", uid, "goalHistory", historyEvent.id), {
      ...validatedHistory,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cloudDeleteGoal(
  uid: string,
  goalId: string,
  historyEvent: GoalHistoryEvent,
): Promise<void> {
  await awaitBootstrap(uid);
  const path = `users/${uid}/goals/${goalId}`;
  const validatedHistory = buildGoalHistoryWriteFields(historyEvent, uid);
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, "users", uid, "goals", goalId));
    batch.set(doc(db, "users", uid, "goalHistory", historyEvent.id), {
      ...validatedHistory,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
