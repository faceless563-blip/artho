import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { AnalyticsView } from "./components/AnalyticsView";
import { DashboardView } from "./components/DashboardView";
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
  AppView,
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  LedgerStorageSchema,
  TransactionRecord,
  TransactionType,
} from "./types/ledger";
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

  const activeAccount = ledger.accounts[0];
  const startingBalancePoisha = activeAccount?.startingBalancePoisha ?? 0;

  const ledgerTotals = useMemo(
    () => calculateLedgerTotals(startingBalancePoisha, ledger.transactions),
    [startingBalancePoisha, ledger.transactions],
  );

  const monthMetrics = useMemo(
    () => calculateMonthMetrics(ledger.transactions, activeMonth),
    [ledger.transactions, activeMonth],
  );

  const donutSlices = useMemo(
    () => collapseForDonut(monthMetrics.expenseBreakdown),
    [monthMetrics.expenseBreakdown],
  );

  const fiveMonthSeries = useMemo(
    () => buildFiveMonthSeries(ledger.transactions, currentCalendarMonth),
    [ledger.transactions, currentCalendarMonth],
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
          ? { ...acc, startingBalancePoisha: newStartingPoisha }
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
        idx === 0 ? { ...acc, startingBalancePoisha: poisha } : acc,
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
          accountId: prev.activeAccountId,
          type: payload.type,
          amountPoisha: payload.amountPoisha,
          currency: "BDT",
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
            onNavigate={setActiveView}
            onOpenAdd={handleOpenAdd}
            onEditTransaction={handleOpenEdit}
          />
        )}

        {activeView === "transactions" && (
          <TransactionsView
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

        {activeView === "analytics" && (
          <AnalyticsView
            activeMonth={activeMonth}
            onPrevMonth={() => setActiveMonth((m) => shiftYearMonth(m, -1))}
            onNextMonth={() => setActiveMonth((m) => shiftYearMonth(m, 1))}
            onSelectMonth={setActiveMonth}
            monthMetrics={monthMetrics}
            donutSlices={donutSlices}
            fiveMonthSeries={fiveMonthSeries}
          />
        )}

        {activeView === "settings" && (
          <SettingsView
            profileName={ledger.profileName}
            onSaveProfileName={handleSaveProfileName}
            darkModeEnabled={ledger.darkModeEnabled}
            onToggleDarkMode={handleToggleDarkMode}
            activeLogoUrl={ledger.activeLogoUrl}
            onSelectLogo={(url) =>
              setLedger((prev) => ({ ...prev, activeLogoUrl: url }))
            }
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
