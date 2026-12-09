import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { AccountsView } from "./components/AccountsView";
import { AnalyticsView } from "./components/AnalyticsView";
import { DashboardView } from "./components/DashboardView";
import { GoalsView } from "./components/GoalsView";
import {
  BdtInfoModal,
  CorruptRecoveryDialog,
  DeleteConfirmDialog,
  LedgerStatusModal,
  OnboardingDialog,
  ProfileNameModal,
  TransactionModal,
} from "./components/Modals";
import { NavigationShell } from "./components/NavigationShell";
import { SettingsView } from "./components/SettingsView";
import { TransactionsView } from "./components/TransactionsView";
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

  // Check ?autostart=1 bypass for automated/instant entry
  const autostartBypass = useMemo(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("autostart") === "1";
  }, []);

  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    !initialBoot.ledger.hasCompletedSetup && !autostartBypass,
  );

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
  ) => {
    setLedger((prev) => ({
      ...prev,
      hasCompletedSetup: true,
      profileName,
      accounts: prev.accounts.map((acc, idx) =>
        idx === 0
          ? {
              ...acc,
              startingBalancePoisha: newStartingPoisha,
              startingBalanceMinorUnits: newStartingPoisha,
            }
          : acc,
      ),
    }));
    setShowOnboarding(false);
  };

  const handleSkipOnboarding = () => {
    setLedger((prev) => ({ ...prev, hasCompletedSetup: true }));
    setShowOnboarding(false);
  };

  const handleToggleDarkMode = () => {
    setLedger((prev) => ({
      ...prev,
      darkModeEnabled: !prev.darkModeEnabled,
    }));
  };

  const handleSaveProfileName = (name: string) => {
    setLedger((prev) => ({
      ...prev,
      profileName: name,
    }));
  };

  const handleSaveStartingBalance = (poisha: number) => {
    setLedger((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc, idx) =>
        idx === 0
          ? {
              ...acc,
              startingBalancePoisha: poisha,
              startingBalanceMinorUnits: poisha,
            }
          : acc,
      ),
    }));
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

    setLedger((prev) => {
      let nextCustomExpenses = prev.customExpenseCategories;
      let nextCustomIncomes = prev.customIncomeCategories;

      if (
        payload.type === "EXPENSE" &&
        !DEFAULT_EXPENSE_CATEGORIES.includes(payload.category) &&
        !prev.customExpenseCategories.includes(payload.category)
      ) {
        nextCustomExpenses = [
          ...prev.customExpenseCategories,
          payload.category,
        ];
      }

      if (
        payload.type === "INCOME" &&
        !DEFAULT_INCOME_CATEGORIES.includes(payload.category) &&
        !prev.customIncomeCategories.includes(payload.category)
      ) {
        nextCustomIncomes = [...prev.customIncomeCategories, payload.category];
      }

      let nextTransactions: TransactionRecord[];
      if (payload.id) {
        nextTransactions = prev.transactions.map((t) =>
          t.id === payload.id
            ? {
                ...t,
                accountId: payload.accountId,
                currency: payload.currency,
                type: payload.type,
                amountPoisha: payload.amountPoisha,
                description: payload.description,
                category: payload.category,
                dateIso: payload.dateIso,
                updatedAtEpochMs: nowMs,
              }
            : t,
        );
      } else {
        const created: TransactionRecord = {
          id: generateId("tx"),
          accountId: payload.accountId || prev.activeAccountId,
          type: payload.type,
          amountPoisha: payload.amountPoisha,
          currency: payload.currency || "BDT",
          description: payload.description,
          category: payload.category,
          dateIso: payload.dateIso,
          createdAtEpochMs: nowMs,
          updatedAtEpochMs: nowMs,
        };
        nextTransactions = [created, ...prev.transactions];
      }

      return {
        ...prev,
        hasCompletedSetup: true,
        transactions: nextTransactions,
        customExpenseCategories: nextCustomExpenses,
        customIncomeCategories: nextCustomIncomes,
      };
    });

    setTxModalState((prev) => ({ ...prev, open: false }));
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    setLedger((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== targetId),
    }));
    setDeleteTarget(null);
  };

  // ============================================================================
  // SAVINGS GOALS HANDLERS (Stage 2)
  // ============================================================================
  const recordGoalHistory = (
    goalId: string,
    goalName: string,
    actionType: GoalHistoryEvent["actionType"],
    amountPoisha?: number,
  ) => {
    const event: GoalHistoryEvent = {
      id: generateId("hist"),
      goalId,
      goalName,
      actionType,
      amountPoisha,
      timestampEpochMs: Date.now(),
      dateIso: getTodayDateIso(),
    };
    setLedger((prev) => ({
      ...prev,
      goalHistory: [event, ...(prev.goalHistory ?? [])],
    }));
  };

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

    setLedger((prev) => ({
      ...prev,
      goals: [...prev.goals, newGoal],
    }));

    recordGoalHistory(newGoal.id, newGoal.name, "CREATED", newGoal.targetMinorUnits);
  };

  const handleEditGoal = (payload: {
    id: string;
    name: string;
    targetMinorUnits: number;
    category: string;
    targetDateIso?: string;
    description?: string;
  }) => {
    const nowMs = Date.now();
    let goalName = payload.name;
    setLedger((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id === payload.id) {
          goalName = payload.name;
          const updatedStatus =
            g.status === "completed" && payload.targetMinorUnits > g.allocatedMinorUnits
              ? "active"
              : g.status;
          return {
            ...g,
            name: payload.name.trim(),
            targetMinorUnits: payload.targetMinorUnits,
            category: payload.category,
            targetDateIso: payload.targetDateIso,
            description: payload.description,
            status: updatedStatus,
            updatedAtEpochMs: nowMs,
          };
        }
        return g;
      }),
    }));
    recordGoalHistory(payload.id, goalName, "EDITED");
  };

  const handleAllocateGoal = (goalId: string, amountPoisha: number) => {
    if (amountPoisha <= 0) return;
    if (amountPoisha > ledgerTotals.availableBalancePoisha) return;

    let targetGoalName = "";
    setLedger((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id === goalId) {
          targetGoalName = g.name;
          const nextAlloc = g.allocatedMinorUnits + amountPoisha;
          const isNowComplete = nextAlloc >= g.targetMinorUnits;
          return {
            ...g,
            allocatedMinorUnits: nextAlloc,
            status: isNowComplete ? "completed" : g.status,
            updatedAtEpochMs: Date.now(),
          };
        }
        return g;
      }),
    }));

    recordGoalHistory(goalId, targetGoalName || "Goal", "ALLOCATED", amountPoisha);
  };

  const handleWithdrawGoal = (goalId: string, amountPoisha: number) => {
    if (amountPoisha <= 0) return;
    let targetGoalName = "";
    setLedger((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id === goalId) {
          targetGoalName = g.name;
          const nextAlloc = Math.max(0, g.allocatedMinorUnits - amountPoisha);
          const wasCompleted = g.status === "completed";
          const nextStatus = wasCompleted && nextAlloc < g.targetMinorUnits ? "active" : g.status;
          return {
            ...g,
            allocatedMinorUnits: nextAlloc,
            status: nextStatus,
            updatedAtEpochMs: Date.now(),
          };
        }
        return g;
      }),
    }));

    recordGoalHistory(goalId, targetGoalName || "Goal", "WITHDRAWN", amountPoisha);
  };

  const handleTogglePauseGoal = (goalId: string) => {
    let targetGoalName = "";
    let toggledAction: GoalHistoryEvent["actionType"] = "PAUSED";
    setLedger((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id === goalId) {
          targetGoalName = g.name;
          if (g.status === "active") {
            toggledAction = "PAUSED";
            return {
              ...g,
              status: "paused" as GoalStatus,
              updatedAtEpochMs: Date.now(),
            };
          } else if (g.status === "paused") {
            toggledAction = "RESUMED";
            return {
              ...g,
              status: "active" as GoalStatus,
              updatedAtEpochMs: Date.now(),
            };
          }
        }
        return g;
      }),
    }));
    recordGoalHistory(goalId, targetGoalName || "Goal", toggledAction);
  };

  const handleCompleteGoal = (goalId: string) => {
    let targetGoalName = "";
    setLedger((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id === goalId) {
          targetGoalName = g.name;
          return {
            ...g,
            status: "completed",
            updatedAtEpochMs: Date.now(),
          };
        }
        return g;
      }),
    }));
    recordGoalHistory(goalId, targetGoalName || "Goal", "COMPLETED");
  };

  const handleDeleteGoal = (goalId: string) => {
    let targetGoalName = "";
    setLedger((prev) => {
      const target = prev.goals.find((g) => g.id === goalId);
      if (target) {
        targetGoalName = target.name;
      }
      return {
        ...prev,
        goals: prev.goals.filter((g) => g.id !== goalId),
      };
    });
    recordGoalHistory(goalId, targetGoalName || "Goal", "DELETED");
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
    setLedger((prev) => ({
      ...prev,
      hasCompletedSetup: true,
      accounts: [...prev.accounts, newAcc],
    }));
  };

  const handleToggleArchiveAccount = (accountId: string) => {
    setLedger((prev) => {
      const nextAccounts = prev.accounts.map((acc) =>
        acc.id === accountId
          ? { ...acc, archived: !acc.archived, updatedAtEpochMs: Date.now() }
          : acc,
      );
      const activeList = nextAccounts.filter((a) => !a.archived);
      const nextActiveId =
        activeList.some((a) => a.id === prev.activeAccountId)
          ? prev.activeAccountId
          : (activeList[0]?.id ?? prev.activeAccountId);
      return {
        ...prev,
        activeAccountId: nextActiveId,
        accounts: nextAccounts,
      };
    });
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
            onSelectActiveAccount={(id) =>
              setLedger((prev) => ({ ...prev, activeAccountId: id }))
            }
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
          />
        )}
      </motion.div>

      {/* Modals */}
      {showOnboarding && (
        <OnboardingDialog
          onComplete={handleCompleteOnboarding}
          onSkip={handleSkipOnboarding}
          logoUrl={ledger.activeLogoUrl}
        />
      )}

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
