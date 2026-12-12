import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AccountsView } from "./components/AccountsView";
import { AnalyticsView } from "./components/AnalyticsView";
import { DashboardView } from "./components/DashboardView";
import { FullPageOnboarding } from "./components/FullPageOnboarding";
import { GoalsView } from "./components/GoalsView";
import {
  BdtInfoModal,
  CorruptRecoveryDialog,
  DeleteConfirmDialog,
  LedgerStatusModal,
  ProfileNameModal,
  TransactionModal,
} from "./components/Modals";
import { NavigationShell } from "./components/NavigationShell";
import { OneTimeSignInModal } from "./components/OneTimeSignInModal";
import { SettingsView } from "./components/SettingsView";
import { TransactionsView } from "./components/TransactionsView";
import { useFirebase } from "./contexts/FirebaseContext";
import {
  cloudCompleteOnboarding,
  cloudCreateAccount,
  cloudCreateGoal,
  cloudDeleteGoal,
  cloudDeleteTransaction,
  cloudEditGoal,
  cloudRecordExchange,
  cloudRecordTransfer,
  cloudSaveStartingBalance,
  cloudSaveTransaction,
  cloudToggleArchiveAccount,
  cloudUpdateGoalAllocation,
  cloudUpdateGoalStatus,
  cloudUpdateWorkspace,
  ensureUserWorkspaceBootstrapped,
  subscribeToCloudLedger,
} from "./services/firestoreLedger";
import {
  AccountRecord,
  AccountType,
  AppView,
  CurrencyCode,
  CurrencyExchangeRecord,
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  GoalCategory,
  GoalHistoryEvent,
  GoalStatus,
  LedgerStorageSchema,
  SavingsGoalStub,
  TransactionRecord,
  TransactionType,
  TransferRecord,
} from "./types/ledger";
import {
  AnalyticsPeriodPreset,
  calculateAnalyticsReport,
  getAvailableCurrencies,
  getSelectableAccountsForCurrency,
} from "./utils/analytics";
import { buildLedgerCsv, getCsvExportFilename } from "./utils/csv";
import {
  DatePreset,
  TypeFilter,
  buildFiveMonthSeries,
  calculateLedgerTotals,
  calculateMonthMetrics,
  collapseForDonut,
  filterTransactions,
  getCurrentYearMonth,
  getTodayDateIso,
  shiftYearMonth,
  sortTransactionsNewestFirst,
} from "./utils/finance";
import {
  SubmissionGuard,
  generateId,
  loadLedger,
  saveLedger,
} from "./utils/storage";
import {
  markCinematicOnboardingSeen,
  markSignInPromptSeen,
  readHasSeenCinematicOnboarding,
  readHasSeenSignInPrompt,
  resolveInitialEntrySurface,
  shouldShowInitialOnboarding,
} from "./utils/entryGate";

export default function App() {
  const initialBoot = useMemo(() => {
    const storage =
      typeof window !== "undefined" ? window.localStorage : null;
    return loadLedger(storage);
  }, []);

  const [ledger, setLedger] = useState<LedgerStorageSchema>(initialBoot.ledger);
  const [corruptRecoveryKey, setCorruptRecoveryKey] = useState<string | null>(
    initialBoot.recoveredFromCorrupt ? initialBoot.backupKey : null,
  );

  // Check ?autostart=1 bypass and ?onboarding=1 replay param
  const { autostartBypass, forceOnboarding } = useMemo(() => {
    if (typeof window === "undefined") {
      return { autostartBypass: false, forceOnboarding: false };
    }
    const params = new URLSearchParams(window.location.search);
    return {
      autostartBypass: params.get("autostart") === "1",
      forceOnboarding: params.get("onboarding") === "1",
    };
  }, []);

  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    const storage =
      typeof window !== "undefined" ? window.localStorage : null;
    return shouldShowInitialOnboarding({
      hasCompletedSetup: initialBoot.ledger.hasCompletedSetup,
      hasSeenCinematicOnboarding: readHasSeenCinematicOnboarding(storage),
      forceOnboarding,
      autostartBypass,
    });
  });
  const [hasSeenSignInPrompt, setHasSeenSignInPrompt] = useState<boolean>(() => {
    const storage =
      typeof window !== "undefined" ? window.localStorage : null;
    return readHasSeenSignInPrompt(storage);
  });
  const [showOneTimeSignInNudge, setShowOneTimeSignInNudge] = useState(false);
  const evaluatedEntryNudgeRef = useRef(false);

  const [activeView, setActiveView] = useState<AppView>("dashboard");
  const currentCalendarMonth = useMemo(() => getCurrentYearMonth(), []);
  const [activeMonth, setActiveMonth] = useState<string>(currentCalendarMonth);

  // Filters state for Transactions view & top search bar
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [datePreset, setDatePreset] = useState<DatePreset>("ALL");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");

  // Stage 5 Analytics filters state
  const [analyticsCurrency, setAnalyticsCurrency] = useState<CurrencyCode>(
    initialBoot.ledger.accounts[0]?.currency ?? "BDT",
  );
  const [analyticsAccountId, setAnalyticsAccountId] = useState<string>("ALL");
  const [analyticsPeriodPreset, setAnalyticsPeriodPreset] =
    useState<AnalyticsPeriodPreset>("THIS_MONTH");
  const [analyticsCustomStart, setAnalyticsCustomStart] = useState<string>(
    `${currentCalendarMonth}-01`,
  );
  const [analyticsCustomEnd, setAnalyticsCustomEnd] = useState<string>(() =>
    getTodayDateIso(),
  );

  // Modals state
  const [txModalState, setTxModalState] = useState<{
    open: boolean;
    mode: "add" | "edit";
    initialType: TransactionType;
    editingTransaction: TransactionRecord | null;
  }>({
    open: false,
    mode: "add",
    initialType: "EXPENSE",
    editingTransaction: null,
  });
  const [deleteTarget, setDeleteTarget] = useState<TransactionRecord | null>(
    null,
  );
  const [showBdtInfo, setShowBdtInfo] = useState(false);
  const [showLedgerStatus, setShowLedgerStatus] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  const submissionGuardRef = useRef(new SubmissionGuard());
  const {
    user,
    authReady,
    signingIn,
    authError,
    signInWithGoogle,
    signOutAccount,
  } = useFirebase();
  const [cloudFatalError, setCloudFatalError] = useState<Error | null>(null);
  const ledgerRef = useRef<LedgerStorageSchema>(ledger);
  ledgerRef.current = ledger;

  if (cloudFatalError) {
    throw cloudFatalError;
  }

  const runCloudTask = useCallback((task: Promise<void>) => {
    void task.catch((err) => {
      setCloudFatalError(err instanceof Error ? err : new Error(String(err)));
    });
  }, []);

  // Auth Readiness Gate: attach Firestore bootstrap & live listeners ONLY when authenticated
  useEffect(() => {
    const uid = user?.uid;
    if (!authReady || !uid) return;

    let disposed = false;
    let unsubscribeCloud: (() => void) | null = null;

    void ensureUserWorkspaceBootstrapped(
      uid,
      ledgerRef.current,
      user.displayName,
    )
      .then(() => {
        if (disposed) return;
        unsubscribeCloud = subscribeToCloudLedger(
          uid,
          (cloudLedger) => {
            if (disposed) return;
            setLedger((prev) => ({
              ...cloudLedger,
              activeLogoUrl: prev.activeLogoUrl,
            }));
            if (
              cloudLedger.hasCompletedSetup &&
              !forceOnboarding &&
              readHasSeenCinematicOnboarding(
                typeof window !== "undefined" ? window.localStorage : null,
              )
            ) {
              setShowOnboarding(false);
            }
          },
          (err) => {
            if (!disposed) {
              setCloudFatalError(err);
            }
          },
        );
      })
      .catch((err) => {
        if (!disposed) {
          setCloudFatalError(
            err instanceof Error ? err : new Error(String(err)),
          );
        }
      });

    return () => {
      disposed = true;
      if (unsubscribeCloud) {
        unsubscribeCloud();
      }
    };
  }, [authReady, user?.uid, user?.displayName]);

  // Evaluate existing-user one-time Google Sign-In pop-up once Firebase auth settles
  useEffect(() => {
    if (!authReady) return;
    if (user) {
      setShowOneTimeSignInNudge(false);
      evaluatedEntryNudgeRef.current = true;
      const storage =
        typeof window !== "undefined" ? window.localStorage : null;
      markSignInPromptSeen(storage);
      setHasSeenSignInPrompt(true);
      return;
    }
    if (evaluatedEntryNudgeRef.current) return;
    evaluatedEntryNudgeRef.current = true;

    const storage =
      typeof window !== "undefined" ? window.localStorage : null;
    const surface = resolveInitialEntrySurface({
      authReady,
      hasSignedInUser: Boolean(user),
      hasCompletedSetup: ledgerRef.current.hasCompletedSetup,
      hasSeenSignInPrompt,
      hasSeenCinematicOnboarding: readHasSeenCinematicOnboarding(storage),
      forceOnboarding,
      autostartBypass,
    });
    if (surface === "signin_nudge") {
      setShowOneTimeSignInNudge(true);
    }
  }, [authReady, user, hasSeenSignInPrompt, autostartBypass, forceOnboarding]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (ledger.darkModeEnabled) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [ledger.darkModeEnabled]);

  // Persist ledger to localStorage whenever state changes
  useEffect(() => {
    if (typeof window !== "undefined") {
      saveLedger(window.localStorage, ledger);
    }
  }, [ledger]);

  const activeAccount =
    ledger.accounts.find((a) => a.id === ledger.activeAccountId) ??
    ledger.accounts[0];
  const startingBalancePoisha =
    activeAccount?.startingBalanceMinorUnits ??
    activeAccount?.startingBalancePoisha ??
    0;

  const bdtPrimaryTransactions = useMemo(
    () =>
      ledger.transactions.filter(
        (tx) => tx.currency === (activeAccount?.currency ?? "BDT"),
      ),
    [ledger.transactions, activeAccount?.currency],
  );

  const ledgerTotals = useMemo(
    () =>
      calculateLedgerTotals(
        startingBalancePoisha,
        bdtPrimaryTransactions,
        ledger.goals,
      ),
    [startingBalancePoisha, bdtPrimaryTransactions, ledger.goals],
  );

  const monthMetrics = useMemo(
    () => calculateMonthMetrics(bdtPrimaryTransactions, activeMonth),
    [bdtPrimaryTransactions, activeMonth],
  );

  const donutSlices = useMemo(
    () => collapseForDonut(monthMetrics.expenseBreakdown),
    [monthMetrics.expenseBreakdown],
  );

  const fiveMonthSeries = useMemo(
    () => buildFiveMonthSeries(bdtPrimaryTransactions, currentCalendarMonth),
    [bdtPrimaryTransactions, currentCalendarMonth],
  );

  const recentTransactions = useMemo(
    () => sortTransactionsNewestFirst(ledger.transactions).slice(0, 4),
    [ledger.transactions],
  );

  const filteredTransactions = useMemo(
    () =>
      filterTransactions(ledger.transactions, {
        query: searchQuery,
        type: typeFilter,
        datePreset,
        customStartDate,
        customEndDate,
        activeMonth,
      }),
    [
      ledger.transactions,
      searchQuery,
      typeFilter,
      datePreset,
      customStartDate,
      customEndDate,
      activeMonth,
    ],
  );

  // Stage 5 Analytics derived values
  const availableAnalyticsCurrencies = useMemo(
    () => getAvailableCurrencies(ledger.accounts, ledger.transactions),
    [ledger.accounts, ledger.transactions],
  );

  const effectiveAnalyticsCurrency = availableAnalyticsCurrencies.includes(
    analyticsCurrency,
  )
    ? analyticsCurrency
    : (availableAnalyticsCurrencies[0] ?? "BDT");

  const selectableAnalyticsAccounts = useMemo(
    () =>
      getSelectableAccountsForCurrency(
        ledger.accounts,
        ledger.transactions,
        effectiveAnalyticsCurrency,
      ),
    [ledger.accounts, ledger.transactions, effectiveAnalyticsCurrency],
  );

  const analyticsReport = useMemo(
    () =>
      calculateAnalyticsReport({
        accounts: ledger.accounts,
        transactions: ledger.transactions,
        transfers: ledger.transfers,
        currencyExchanges: ledger.currencyExchanges,
        goals: ledger.goals,
        goalHistory: ledger.goalHistory,
        filters: {
          currency: effectiveAnalyticsCurrency,
          accountId: analyticsAccountId,
          periodPreset: analyticsPeriodPreset,
          customStartDate: analyticsCustomStart,
          customEndDate: analyticsCustomEnd,
        },
      }),
    [
      ledger.accounts,
      ledger.transactions,
      ledger.transfers,
      ledger.currencyExchanges,
      ledger.goals,
      ledger.goalHistory,
      effectiveAnalyticsCurrency,
      analyticsAccountId,
      analyticsPeriodPreset,
      analyticsCustomStart,
      analyticsCustomEnd,
    ],
  );

  const handleCompleteOnboarding = (
    profileName: string,
    newStartingPoisha: number,
    startingBalanceProvided = true,
  ) => {
    const nowMs = Date.now();
    const primaryAccId = ledger.accounts[0]?.id ?? "acc_primary_bdt";
    const wasAlreadySetup = ledger.hasCompletedSetup;
    const nextProfileName = profileName || (wasAlreadySetup ? ledger.profileName : "");
    const existingBalance =
      ledger.accounts[0]?.startingBalanceMinorUnits ??
      ledger.accounts[0]?.startingBalancePoisha ??
      0;
    const nextStartingBalance =
      wasAlreadySetup && !startingBalanceProvided
        ? existingBalance
        : newStartingPoisha;

    setLedger((prev) => ({
      ...prev,
      hasCompletedSetup: true,
      profileName: nextProfileName,
      accounts: prev.accounts.map((acc, idx) =>
        idx === 0
          ? {
              ...acc,
              startingBalancePoisha: nextStartingBalance,
              startingBalanceMinorUnits: nextStartingBalance,
              updatedAtEpochMs: nowMs,
            }
          : acc,
      ),
    }));
    setShowOnboarding(false);
    setShowOneTimeSignInNudge(false);
    const storage = typeof window !== "undefined" ? window.localStorage : null;
    markSignInPromptSeen(storage);
    markCinematicOnboardingSeen(storage);
    setHasSeenSignInPrompt(true);
    if (user?.uid) {
      if (wasAlreadySetup && !startingBalanceProvided) {
        if (nextProfileName !== ledger.profileName) {
          runCloudTask(
            cloudUpdateWorkspace(user.uid, { profileName: nextProfileName }),
          );
        }
      } else {
        runCloudTask(
          cloudCompleteOnboarding(
            user.uid,
            nextProfileName,
            primaryAccId,
            nextStartingBalance,
            nowMs,
          ),
        );
      }
    }
  };

  const handleSkipOnboarding = () => {
    setLedger((prev) => ({ ...prev, hasCompletedSetup: true }));
    setShowOnboarding(false);
    setShowOneTimeSignInNudge(false);
    const storage = typeof window !== "undefined" ? window.localStorage : null;
    markSignInPromptSeen(storage);
    markCinematicOnboardingSeen(storage);
    setHasSeenSignInPrompt(true);
    if (user?.uid && !ledger.hasCompletedSetup) {
      runCloudTask(
        cloudUpdateWorkspace(user.uid, { hasCompletedSetup: true }),
      );
    }
  };

  const handleToggleDarkMode = () => {
    const nextDark = !ledger.darkModeEnabled;
    setLedger((prev) => ({
      ...prev,
      darkModeEnabled: nextDark,
    }));
    if (user?.uid) {
      runCloudTask(
        cloudUpdateWorkspace(user.uid, { darkModeEnabled: nextDark }),
      );
    }
  };

  const handleSaveProfileName = (name: string) => {
    setLedger((prev) => ({
      ...prev,
      profileName: name,
    }));
    if (user?.uid) {
      runCloudTask(cloudUpdateWorkspace(user.uid, { profileName: name }));
    }
  };

  const handleSaveStartingBalance = (poisha: number) => {
    const nowMs = Date.now();
    const primaryAccId = ledger.accounts[0]?.id ?? "acc_primary_bdt";
    setLedger((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc, idx) =>
        idx === 0
          ? {
              ...acc,
              startingBalancePoisha: poisha,
              startingBalanceMinorUnits: poisha,
              updatedAtEpochMs: nowMs,
            }
          : acc,
      ),
    }));
    if (user?.uid) {
      runCloudTask(
        cloudSaveStartingBalance(user.uid, primaryAccId, poisha, nowMs),
      );
    }
  };

  const handleOpenAdd = (defaultType: TransactionType = "EXPENSE") => {
    setTxModalState({
      open: true,
      mode: "add",
      initialType: defaultType,
      editingTransaction: null,
    });
  };

  const handleOpenEdit = (tx: TransactionRecord) => {
    setTxModalState({
      open: true,
      mode: "edit",
      initialType: tx.type,
      editingTransaction: tx,
    });
  };

  const handleSaveTransaction = (payload: {
    id?: string;
    accountId: string;
    currency: CurrencyCode;
    type: TransactionType;
    amountPoisha: number;
    description: string;
    category: string;
    dateIso: string;
    submissionToken: string;
  }) => {
    if (!submissionGuardRef.current.claim(payload.submissionToken)) {
      return;
    }

    const nowMs = Date.now();
    let nextCustomExpenses = ledger.customExpenseCategories;
    let nextCustomIncomes = ledger.customIncomeCategories;

    if (
      payload.type === "EXPENSE" &&
      !DEFAULT_EXPENSE_CATEGORIES.includes(payload.category) &&
      !ledger.customExpenseCategories.includes(payload.category)
    ) {
      nextCustomExpenses = [
        ...ledger.customExpenseCategories,
        payload.category,
      ];
    }

    if (
      payload.type === "INCOME" &&
      !DEFAULT_INCOME_CATEGORIES.includes(payload.category) &&
      !ledger.customIncomeCategories.includes(payload.category)
    ) {
      nextCustomIncomes = [...ledger.customIncomeCategories, payload.category];
    }

    const isEdit = Boolean(payload.id);
    const existingTx = payload.id
      ? ledger.transactions.find((t) => t.id === payload.id)
      : undefined;

    const savedTx: TransactionRecord = existingTx
      ? {
          ...existingTx,
          accountId: payload.accountId,
          currency: payload.currency,
          type: payload.type,
          amountPoisha: payload.amountPoisha,
          description: payload.description,
          category: payload.category,
          dateIso: payload.dateIso,
          updatedAtEpochMs: nowMs,
        }
      : {
          id: generateId("tx"),
          accountId: payload.accountId || ledger.activeAccountId,
          type: payload.type,
          amountPoisha: payload.amountPoisha,
          currency: payload.currency || "BDT",
          description: payload.description,
          category: payload.category,
          dateIso: payload.dateIso,
          createdAtEpochMs: nowMs,
          updatedAtEpochMs: nowMs,
        };

    setLedger((prev) => ({
      ...prev,
      hasCompletedSetup: true,
      transactions: isEdit
        ? prev.transactions.map((t) => (t.id === savedTx.id ? savedTx : t))
        : [savedTx, ...prev.transactions],
      customExpenseCategories: nextCustomExpenses,
      customIncomeCategories: nextCustomIncomes,
    }));

    setTxModalState((prev) => ({ ...prev, open: false }));

    if (user?.uid) {
      const workspacePatch: Partial<{
        hasCompletedSetup: boolean;
        customExpenseCategories: string[];
        customIncomeCategories: string[];
      }> = {};
      if (!ledger.hasCompletedSetup) {
        workspacePatch.hasCompletedSetup = true;
      }
      if (nextCustomExpenses !== ledger.customExpenseCategories) {
        workspacePatch.customExpenseCategories = nextCustomExpenses;
      }
      if (nextCustomIncomes !== ledger.customIncomeCategories) {
        workspacePatch.customIncomeCategories = nextCustomIncomes;
      }
      runCloudTask(
        cloudSaveTransaction(user.uid, savedTx, isEdit, workspacePatch),
      );
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    setLedger((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== targetId),
    }));
    setDeleteTarget(null);
    if (user?.uid) {
      runCloudTask(cloudDeleteTransaction(user.uid, targetId));
    }
  };

  // ============================================================================
  // SAVINGS GOALS HANDLERS (Stage 2)
  // ============================================================================
  const buildGoalHistoryEvent = (
    goalId: string,
    goalName: string,
    actionType: GoalHistoryEvent["actionType"],
    amountPoisha?: number,
    nowMs: number = Date.now(),
  ): GoalHistoryEvent => ({
    id: generateId("hist"),
    goalId,
    goalName,
    actionType,
    amountPoisha,
    timestampEpochMs: nowMs,
    dateIso: getTodayDateIso(),
  });

  const handleCreateGoal = (payload: {
    name: string;
    targetMinorUnits: number;
    category: GoalCategory | string;
    targetDateIso?: string;
    description?: string;
  }) => {
    const nowMs = Date.now();
    const newGoal: SavingsGoalStub = {
      id: generateId("goal"),
      name: payload.name.trim(),
      targetMinorUnits: payload.targetMinorUnits,
      allocatedMinorUnits: 0,
      currency: "BDT",
      category: payload.category,
      targetDateIso: payload.targetDateIso,
      description: payload.description,
      status: "active",
      createdAtEpochMs: nowMs,
      updatedAtEpochMs: nowMs,
    };
    const event = buildGoalHistoryEvent(
      newGoal.id,
      newGoal.name,
      "CREATED",
      newGoal.targetMinorUnits,
      nowMs,
    );

    setLedger((prev) => ({
      ...prev,
      goals: [...prev.goals, newGoal],
      goalHistory: [event, ...(prev.goalHistory ?? [])],
    }));

    if (user?.uid) {
      runCloudTask(cloudCreateGoal(user.uid, newGoal, event));
    }
  };

  const handleEditGoal = (payload: {
    id: string;
    name: string;
    targetMinorUnits: number;
    category: string;
    targetDateIso?: string;
    description?: string;
  }) => {
    const existingGoal = ledger.goals.find((g) => g.id === payload.id);
    if (!existingGoal) return;
    const nowMs = Date.now();
    const updatedStatus: GoalStatus =
      existingGoal.status === "completed" &&
      payload.targetMinorUnits > existingGoal.allocatedMinorUnits
        ? "active"
        : existingGoal.status;
    const updatedGoal: SavingsGoalStub = {
      ...existingGoal,
      name: payload.name.trim(),
      targetMinorUnits: payload.targetMinorUnits,
      category: payload.category,
      targetDateIso: payload.targetDateIso,
      description: payload.description,
      status: updatedStatus,
      updatedAtEpochMs: nowMs,
    };
    const event = buildGoalHistoryEvent(
      updatedGoal.id,
      updatedGoal.name,
      "EDITED",
      undefined,
      nowMs,
    );

    setLedger((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === payload.id ? updatedGoal : g)),
      goalHistory: [event, ...(prev.goalHistory ?? [])],
    }));

    if (user?.uid) {
      runCloudTask(cloudEditGoal(user.uid, updatedGoal, event));
    }
  };

  const handleAllocateGoal = (goalId: string, amountPoisha: number) => {
    if (amountPoisha <= 0) return;
    if (amountPoisha > ledgerTotals.availableBalancePoisha) return;
    const existingGoal = ledger.goals.find((g) => g.id === goalId);
    if (!existingGoal) return;

    const nowMs = Date.now();
    const nextAlloc = existingGoal.allocatedMinorUnits + amountPoisha;
    const nextStatus: GoalStatus =
      nextAlloc >= existingGoal.targetMinorUnits
        ? "completed"
        : existingGoal.status;

    const event = buildGoalHistoryEvent(
      goalId,
      existingGoal.name || "Goal",
      "ALLOCATED",
      amountPoisha,
      nowMs,
    );

    setLedger((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              allocatedMinorUnits: nextAlloc,
              status: nextStatus,
              updatedAtEpochMs: nowMs,
            }
          : g,
      ),
      goalHistory: [event, ...(prev.goalHistory ?? [])],
    }));

    if (user?.uid) {
      runCloudTask(
        cloudUpdateGoalAllocation(
          user.uid,
          goalId,
          nextAlloc,
          nextStatus,
          nowMs,
          event,
        ),
      );
    }
  };

  const handleWithdrawGoal = (goalId: string, amountPoisha: number) => {
    if (amountPoisha <= 0) return;
    const existingGoal = ledger.goals.find((g) => g.id === goalId);
    if (!existingGoal) return;

    const nowMs = Date.now();
    const nextAlloc = Math.max(0, existingGoal.allocatedMinorUnits - amountPoisha);
    const nextStatus: GoalStatus =
      existingGoal.status === "completed" &&
      nextAlloc < existingGoal.targetMinorUnits
        ? "active"
        : existingGoal.status;

    const event = buildGoalHistoryEvent(
      goalId,
      existingGoal.name || "Goal",
      "WITHDRAWN",
      amountPoisha,
      nowMs,
    );

    setLedger((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              allocatedMinorUnits: nextAlloc,
              status: nextStatus,
              updatedAtEpochMs: nowMs,
            }
          : g,
      ),
      goalHistory: [event, ...(prev.goalHistory ?? [])],
    }));

    if (user?.uid) {
      runCloudTask(
        cloudUpdateGoalAllocation(
          user.uid,
          goalId,
          nextAlloc,
          nextStatus,
          nowMs,
          event,
        ),
      );
    }
  };

  const handleTogglePauseGoal = (goalId: string) => {
    const existingGoal = ledger.goals.find((g) => g.id === goalId);
    if (!existingGoal) return;
    if (existingGoal.status !== "active" && existingGoal.status !== "paused") {
      return;
    }

    const nowMs = Date.now();
    const nextStatus: GoalStatus =
      existingGoal.status === "active" ? "paused" : "active";
    const toggledAction: GoalHistoryEvent["actionType"] =
      existingGoal.status === "active" ? "PAUSED" : "RESUMED";
    const event = buildGoalHistoryEvent(
      goalId,
      existingGoal.name || "Goal",
      toggledAction,
      undefined,
      nowMs,
    );

    setLedger((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? { ...g, status: nextStatus, updatedAtEpochMs: nowMs }
          : g,
      ),
      goalHistory: [event, ...(prev.goalHistory ?? [])],
    }));

    if (user?.uid) {
      runCloudTask(
        cloudUpdateGoalStatus(user.uid, goalId, nextStatus, nowMs, event),
      );
    }
  };

  const handleCompleteGoal = (goalId: string) => {
    const existingGoal = ledger.goals.find((g) => g.id === goalId);
    if (!existingGoal) return;

    const nowMs = Date.now();
    const event = buildGoalHistoryEvent(
      goalId,
      existingGoal.name || "Goal",
      "COMPLETED",
      undefined,
      nowMs,
    );

    setLedger((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? { ...g, status: "completed", updatedAtEpochMs: nowMs }
          : g,
      ),
      goalHistory: [event, ...(prev.goalHistory ?? [])],
    }));

    if (user?.uid) {
      runCloudTask(
        cloudUpdateGoalStatus(user.uid, goalId, "completed", nowMs, event),
      );
    }
  };

  const handleDeleteGoal = (goalId: string) => {
    const existingGoal = ledger.goals.find((g) => g.id === goalId);
    const nowMs = Date.now();
    const event = buildGoalHistoryEvent(
      goalId,
      existingGoal?.name || "Goal",
      "DELETED",
      undefined,
      nowMs,
    );

    setLedger((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== goalId),
      goalHistory: [event, ...(prev.goalHistory ?? [])],
    }));

    if (user?.uid) {
      runCloudTask(cloudDeleteGoal(user.uid, goalId, event));
    }
  };

  // ============================================================================
  // ACCOUNTS, TRANSFERS & EXCHANGES HANDLERS (Stage 3)
  // ============================================================================
  const handleCreateAccount = (payload: {
    name: string;
    currency: CurrencyCode;
    accountType: AccountType;
    startingBalanceMinorUnits: number;
    description?: string;
  }) => {
    const nowMs = Date.now();
    const newAcc: AccountRecord = {
      id: generateId("acc"),
      name: payload.name,
      currency: payload.currency,
      accountType: payload.accountType,
      startingBalancePoisha: payload.startingBalanceMinorUnits,
      startingBalanceMinorUnits: payload.startingBalanceMinorUnits,
      description: payload.description,
      archived: false,
      createdAtEpochMs: nowMs,
      updatedAtEpochMs: nowMs,
    };
    const markSetupComplete = !ledger.hasCompletedSetup;
    setLedger((prev) => ({
      ...prev,
      hasCompletedSetup: true,
      accounts: [...prev.accounts, newAcc],
    }));
    if (user?.uid) {
      runCloudTask(cloudCreateAccount(user.uid, newAcc, markSetupComplete));
    }
  };

  const handleToggleArchiveAccount = (accountId: string) => {
    const target = ledger.accounts.find((acc) => acc.id === accountId);
    if (!target) return;
    const nowMs = Date.now();
    const nextArchived = !target.archived;
    const nextAccounts = ledger.accounts.map((acc) =>
      acc.id === accountId
        ? { ...acc, archived: nextArchived, updatedAtEpochMs: nowMs }
        : acc,
    );
    const activeList = nextAccounts.filter((a) => !a.archived);
    const nextActiveId = activeList.some((a) => a.id === ledger.activeAccountId)
      ? ledger.activeAccountId
      : (activeList[0]?.id ?? ledger.activeAccountId);

    setLedger((prev) => ({
      ...prev,
      activeAccountId: nextActiveId,
      accounts: nextAccounts,
    }));

    if (user?.uid) {
      runCloudTask(
        cloudToggleArchiveAccount(
          user.uid,
          accountId,
          nextArchived,
          nowMs,
          nextActiveId !== ledger.activeAccountId ? nextActiveId : undefined,
        ),
      );
    }
  };

  const handleRecordTransfer = (payload: {
    sourceAccountId: string;
    destinationAccountId: string;
    amountMinorUnits: number;
    description?: string;
    dateIso: string;
  }) => {
    const src = ledger.accounts.find((a) => a.id === payload.sourceAccountId);
    if (!src) return;
    const record: TransferRecord = {
      id: generateId("tr"),
      sourceAccountId: payload.sourceAccountId,
      destinationAccountId: payload.destinationAccountId,
      currency: src.currency,
      amountMinorUnits: payload.amountMinorUnits,
      description: payload.description,
      dateIso: payload.dateIso,
      createdAtEpochMs: Date.now(),
    };
    setLedger((prev) => ({
      ...prev,
      transfers: [record, ...(prev.transfers ?? [])],
    }));
    if (user?.uid) {
      runCloudTask(cloudRecordTransfer(user.uid, record));
    }
  };

  const handleRecordExchange = (payload: {
    sourceAccountId: string;
    destinationAccountId: string;
    sourceAmountMinorUnits: number;
    destinationAmountMinorUnits: number;
    dateIso: string;
  }) => {
    const src = ledger.accounts.find((a) => a.id === payload.sourceAccountId);
    const dst = ledger.accounts.find(
      (a) => a.id === payload.destinationAccountId,
    );
    if (!src || !dst) return;
    const record: CurrencyExchangeRecord = {
      id: generateId("ex"),
      sourceAccountId: payload.sourceAccountId,
      destinationAccountId: payload.destinationAccountId,
      sourceCurrency: src.currency,
      destinationCurrency: dst.currency,
      sourceAmountMinorUnits: payload.sourceAmountMinorUnits,
      destinationAmountMinorUnits: payload.destinationAmountMinorUnits,
      exchangeRate:
        payload.sourceAmountMinorUnits > 0
          ? Number(
              (
                payload.destinationAmountMinorUnits /
                payload.sourceAmountMinorUnits
              ).toFixed(6),
            )
          : 1,
      dateIso: payload.dateIso,
      createdAtEpochMs: Date.now(),
    };
    setLedger((prev) => ({
      ...prev,
      currencyExchanges: [record, ...(prev.currencyExchanges ?? [])],
    }));
    if (user?.uid) {
      runCloudTask(cloudRecordExchange(user.uid, record));
    }
  };

  const handleExportCsv = () => {
    const todayIso = getTodayDateIso();
    const csv = buildLedgerCsv(startingBalancePoisha, ledger.transactions);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", getCsvExportFilename(todayIso));
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (showOnboarding) {
    return (
      <>
        <FullPageOnboarding
          onComplete={handleCompleteOnboarding}
          onSkip={handleSkipOnboarding}
          logoUrl={ledger.activeLogoUrl}
          initialProfileName={ledger.profileName}
          hasExistingSetup={ledger.hasCompletedSetup}
          authUser={user}
          signingIn={signingIn}
          authError={authError}
          onSignInWithGoogle={() => {
            void signInWithGoogle();
          }}
        />
        {corruptRecoveryKey && (
          <CorruptRecoveryDialog
            backupKey={corruptRecoveryKey}
            onDismiss={() => setCorruptRecoveryKey(null)}
          />
        )}
      </>
    );
  }

  return (
    <NavigationShell
      activeView={activeView}
      onNavigate={setActiveView}
      profileName={ledger.profileName}
      darkModeEnabled={ledger.darkModeEnabled}
      onToggleDarkMode={handleToggleDarkMode}
      activeLogoUrl={ledger.activeLogoUrl}
      topSearchQuery={searchQuery}
      onTopSearchChange={setSearchQuery}
      onTopSearchSubmit={() => setActiveView("transactions")}
      onOpenAddTransaction={() => handleOpenAdd("EXPENSE")}
      onOpenBdtInfo={() => setShowBdtInfo(true)}
      onOpenLedgerStatus={() => setShowLedgerStatus(true)}
      onOpenProfileEdit={() => setShowProfileModal(true)}
      userPhotoUrl={user?.photoURL}
      userEmail={user?.email}
    >
      <motion.div
        key={activeView}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 30 }}
        className="relative z-10"
      >
        {activeView === "dashboard" && (
          <DashboardView
            profileName={ledger.profileName}
            accountName={activeAccount?.name ?? "Primary Account"}
            activeMonth={activeMonth}
            onPrevMonth={() => setActiveMonth((m) => shiftYearMonth(m, -1))}
            onNextMonth={() => setActiveMonth((m) => shiftYearMonth(m, 1))}
            onSelectMonth={setActiveMonth}
            ledgerTotals={ledgerTotals}
            monthMetrics={monthMetrics}
            donutSlices={donutSlices}
            fiveMonthSeries={fiveMonthSeries}
            recentTransactions={recentTransactions}
            goals={ledger.goals}
            onNavigate={setActiveView}
            onOpenAdd={handleOpenAdd}
            onEditTransaction={handleOpenEdit}
          />
        )}

        {activeView === "transactions" && (
          <TransactionsView
            availableBalancePoisha={ledgerTotals.availableBalancePoisha}
            filteredTransactions={filteredTransactions}
            totalTransactionCount={ledger.transactions.length}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            typeFilter={typeFilter}
            onTypeFilterChange={setTypeFilter}
            datePreset={datePreset}
            onDatePresetChange={setDatePreset}
            customStartDate={customStartDate}
            customEndDate={customEndDate}
            onCustomStartDateChange={setCustomStartDate}
            onCustomEndDateChange={setCustomEndDate}
            onResetFilters={() => {
              setSearchQuery("");
              setTypeFilter("ALL");
              setDatePreset("ALL");
              setCustomStartDate("");
              setCustomEndDate("");
            }}
            onOpenAdd={() => handleOpenAdd("EXPENSE")}
            onEditTransaction={handleOpenEdit}
            onRequestDelete={setDeleteTarget}
          />
        )}

        {activeView === "goals" && (
          <GoalsView
            totalBalancePoisha={ledgerTotals.totalBalancePoisha}
            availableBalancePoisha={ledgerTotals.availableBalancePoisha}
            totalReservedPoisha={ledgerTotals.totalReservedPoisha}
            goals={ledger.goals}
            goalHistory={ledger.goalHistory ?? []}
            onAllocateGoal={handleAllocateGoal}
            onWithdrawGoal={handleWithdrawGoal}
            onCreateGoal={handleCreateGoal}
            onEditGoal={handleEditGoal}
            onTogglePauseGoal={handleTogglePauseGoal}
            onCompleteGoal={handleCompleteGoal}
            onDeleteGoal={handleDeleteGoal}
          />
        )}

        {activeView === "accounts" && (
          <AccountsView
            accounts={ledger.accounts}
            activeAccountId={ledger.activeAccountId}
            transactions={ledger.transactions}
            transfers={ledger.transfers ?? []}
            currencyExchanges={ledger.currencyExchanges ?? []}
            onSelectActiveAccount={(id) => {
              setLedger((prev) => ({ ...prev, activeAccountId: id }));
              if (user?.uid) {
                runCloudTask(
                  cloudUpdateWorkspace(user.uid, { activeAccountId: id }),
                );
              }
            }}
            onCreateAccount={handleCreateAccount}
            onToggleArchiveAccount={handleToggleArchiveAccount}
            onRecordTransfer={handleRecordTransfer}
            onRecordExchange={handleRecordExchange}
          />
        )}

        {activeView === "analytics" && (
          <AnalyticsView
            report={analyticsReport}
            availableCurrencies={availableAnalyticsCurrencies}
            selectedCurrency={effectiveAnalyticsCurrency}
            onSelectCurrency={(c) => {
              setAnalyticsCurrency(c);
              setAnalyticsAccountId("ALL");
            }}
            selectedAccountId={analyticsAccountId}
            onSelectAccount={setAnalyticsAccountId}
            periodPreset={analyticsPeriodPreset}
            onSelectPeriodPreset={setAnalyticsPeriodPreset}
            customStartDate={analyticsCustomStart}
            customEndDate={analyticsCustomEnd}
            onCustomStartDateChange={setAnalyticsCustomStart}
            onCustomEndDateChange={setAnalyticsCustomEnd}
            selectableAccounts={selectableAnalyticsAccounts}
            totalLedgerTransactionsCount={ledger.transactions.length}
            onOpenAdd={handleOpenAdd}
            onEditTransaction={handleOpenEdit}
            onRequestDelete={setDeleteTarget}
          />
        )}

        {activeView === "settings" && (
          <SettingsView
            profileName={ledger.profileName}
            onSaveProfileName={handleSaveProfileName}
            darkModeEnabled={ledger.darkModeEnabled}
            onToggleDarkMode={handleToggleDarkMode}
            startingBalancePoisha={startingBalancePoisha}
            onSaveStartingBalance={handleSaveStartingBalance}
            transactionCount={ledger.transactions.length}
            onExportCsv={handleExportCsv}
            authUser={user}
            authReady={authReady}
            signingIn={signingIn}
            authError={authError}
            onSignInWithGoogle={() => {
              void signInWithGoogle();
            }}
            onSignOut={() => {
              void signOutAccount();
            }}
            onReplayOnboarding={() => {
              setShowOnboarding(true);
            }}
          />
        )}
      </motion.div>

      {/* One-time jumping mascot Google Sign-In pop-up for existing users */}
      <AnimatePresence>
        {showOneTimeSignInNudge && !user && (
          <OneTimeSignInModal
            signingIn={signingIn}
            authError={authError}
            onSignInWithGoogle={() => {
              const storage =
                typeof window !== "undefined" ? window.localStorage : null;
              markSignInPromptSeen(storage);
              setHasSeenSignInPrompt(true);
              void signInWithGoogle();
            }}
            onDismiss={() => {
              const storage =
                typeof window !== "undefined" ? window.localStorage : null;
              markSignInPromptSeen(storage);
              setHasSeenSignInPrompt(true);
              setShowOneTimeSignInNudge(false);
            }}
          />
        )}
      </AnimatePresence>

      {txModalState.open && (
        <TransactionModal
          mode={txModalState.mode}
          initialType={txModalState.initialType}
          editingTransaction={txModalState.editingTransaction}
          accounts={ledger.accounts}
          defaultAccountId={ledger.activeAccountId}
          customExpenseCategories={ledger.customExpenseCategories}
          customIncomeCategories={ledger.customIncomeCategories}
          onClose={() =>
            setTxModalState((prev) => ({ ...prev, open: false }))
          }
          onSave={handleSaveTransaction}
        />
      )}

      {deleteTarget && (
        <DeleteConfirmDialog
          transaction={deleteTarget}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      )}

      {showBdtInfo && <BdtInfoModal onClose={() => setShowBdtInfo(false)} />}

      {showLedgerStatus && (
        <LedgerStatusModal
          accountName={activeAccount?.name ?? "Primary Account"}
          transactionCount={ledger.transactions.length}
          ledgerTotals={ledgerTotals}
          onClose={() => setShowLedgerStatus(false)}
        />
      )}

      {showProfileModal && (
        <ProfileNameModal
          currentName={ledger.profileName}
          onSave={handleSaveProfileName}
          onClose={() => setShowProfileModal(false)}
          authUser={user}
          signingIn={signingIn}
          authError={authError}
          onSignInWithGoogle={() => {
            void signInWithGoogle();
          }}
          onSignOut={() => {
            void signOutAccount();
          }}
        />
      )}

      {corruptRecoveryKey && (
        <CorruptRecoveryDialog
          backupKey={corruptRecoveryKey}
          onDismiss={() => setCorruptRecoveryKey(null)}
        />
      )}
    </NavigationShell>
  );
}
