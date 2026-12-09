import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Edit3,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Target,
  Trash2,
  X,
} from "lucide-react";
import {
  GoalCategory,
  GoalHistoryEvent,
  GoalStatus,
  SavingsGoalStub,
} from "../types/ledger";
import { formatDisplayDate, getTodayDateIso } from "../utils/finance";
import { formatPoisha, parsePositiveBdtToPoisha } from "../utils/money";
import { AnimatedNumber } from "./AnimatedNumber";

interface GoalsViewProps {
  totalBalancePoisha: number;
  availableBalancePoisha: number;
  totalReservedPoisha: number;
  goals: SavingsGoalStub[];
  goalHistory: GoalHistoryEvent[];
  onAllocateGoal: (goalId: string, amountPoisha: number) => void;
  onWithdrawGoal: (goalId: string, amountPoisha: number) => void;
  onCreateGoal: (payload: {
    name: string;
    targetMinorUnits: number;
    category: GoalCategory | string;
    targetDateIso?: string;
    description?: string;
  }) => void;
  onEditGoal: (payload: {
    id: string;
    name: string;
    targetMinorUnits: number;
    category: string;
    targetDateIso?: string;
    description?: string;
  }) => void;
  onTogglePauseGoal: (goalId: string) => void;
  onCompleteGoal: (goalId: string) => void;
  onDeleteGoal: (goalId: string) => void;
}

const GOAL_CATEGORIES: GoalCategory[] = [
  "Electronics",
  "Education",
  "Travel",
  "Emergency Fund",
  "Personal",
  "Lifestyle",
  "Other",
];

export const GoalsView: React.FC<GoalsViewProps> = ({
  totalBalancePoisha,
  availableBalancePoisha,
  totalReservedPoisha,
  goals,
  goalHistory,
  onAllocateGoal,
  onWithdrawGoal,
  onCreateGoal,
  onEditGoal,
  onTogglePauseGoal,
  onCompleteGoal,
  onDeleteGoal,
}) => {
  const [filterTab, setFilterTab] = useState<"all" | "active" | "paused" | "completed">("active");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoalStub | null>(null);

  // Allocate / Withdraw modal state
  const [activeModalAction, setActiveModalAction] = useState<{
    type: "allocate" | "withdraw";
    goal: SavingsGoalStub;
  } | null>(null);
  const [modalAmountInput, setModalAmountInput] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);

  // Delete confirm modal state
  const [deleteTargetGoal, setDeleteTargetGoal] = useState<SavingsGoalStub | null>(null);

  // Create form state
  const [createName, setCreateName] = useState("");
  const [createTarget, setCreateTarget] = useState("25000");
  const [createCategory, setCreateCategory] = useState<string>("Personal");
  const [createDate, setCreateDate] = useState("");
  const [createDesc, setCreateDesc] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);

  // Edit form state
  const [editName, setEditName] = useState("");
  const [editTarget, setEditTarget] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const totalTargetPoisha = goals.reduce((sum, g) => sum + g.targetMinorUnits, 0);
  const overallProgressPct =
    totalTargetPoisha > 0
      ? Math.min(100, Math.round((totalReservedPoisha / totalTargetPoisha) * 100))
      : 0;

  const filteredGoals = goals.filter((g) => {
    if (filterTab === "active") return g.status === "active";
    if (filterTab === "paused") return g.status === "paused";
    if (filterTab === "completed") return g.status === "completed";
    return true;
  });

  const handleOpenCreate = () => {
    setCreateName("");
    setCreateTarget("25000");
    setCreateCategory("Personal");
    setCreateDate("");
    setCreateDesc("");
    setCreateError(null);
    setShowCreateModal(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = createName.trim();
    if (!trimmedName) {
      setCreateError("Goal name is required.");
      return;
    }
    const parsedTarget = parsePositiveBdtToPoisha(createTarget);
    if (parsedTarget === null || parsedTarget <= 0) {
      setCreateError("Target amount must be greater than zero.");
      return;
    }
    setCreateError(null);
    onCreateGoal({
      name: trimmedName,
      targetMinorUnits: parsedTarget,
      category: createCategory,
      targetDateIso: createDate ? createDate : undefined,
      description: createDesc.trim() ? createDesc.trim() : undefined,
    });
    setShowCreateModal(false);
  };

  const handleOpenEdit = (goal: SavingsGoalStub) => {
    setEditingGoal(goal);
    setEditName(goal.name);
    setEditTarget(String(goal.targetMinorUnits / 100));
    setEditCategory(goal.category || "Personal");
    setEditDate(goal.targetDateIso || "");
    setEditDesc(goal.description || "");
    setEditError(null);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGoal) return;
    const trimmedName = editName.trim();
    if (!trimmedName) {
      setEditError("Goal name is required.");
      return;
    }
    const parsedTarget = parsePositiveBdtToPoisha(editTarget);
    if (parsedTarget === null || parsedTarget <= 0) {
      setEditError("Target amount must be greater than zero.");
      return;
    }
    if (parsedTarget < editingGoal.allocatedMinorUnits) {
      setEditError(
        `Target cannot be less than already allocated amount (${formatPoisha(editingGoal.allocatedMinorUnits)}).`,
      );
      return;
    }
    setEditError(null);
    onEditGoal({
      id: editingGoal.id,
      name: trimmedName,
      targetMinorUnits: parsedTarget,
      category: editCategory,
      targetDateIso: editDate ? editDate : undefined,
      description: editDesc.trim() ? editDesc.trim() : undefined,
    });
    setEditingGoal(null);
  };

  const handleOpenActionModal = (type: "allocate" | "withdraw", goal: SavingsGoalStub) => {
    setActiveModalAction({ type, goal });
    setModalAmountInput(type === "allocate" ? "5000" : String(Math.floor(goal.allocatedMinorUnits / 100)));
    setModalError(null);
  };

  const handleActionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalAction) return;
    const { type, goal } = activeModalAction;
    const parsed = parsePositiveBdtToPoisha(modalAmountInput);
    if (parsed === null || parsed <= 0) {
      setModalError("Enter a valid positive amount.");
      return;
    }

    if (type === "allocate") {
      if (parsed > availableBalancePoisha) {
        setModalError(
          `Insufficient available balance. You have ${formatPoisha(availableBalancePoisha)} available.`,
        );
        return;
      }
      const remainingTarget = goal.targetMinorUnits - goal.allocatedMinorUnits;
      if (parsed > remainingTarget) {
        setModalError(
          `Amount exceeds remaining target (${formatPoisha(remainingTarget)}).`,
        );
        return;
      }
      onAllocateGoal(goal.id, parsed);
    } else {
      if (parsed > goal.allocatedMinorUnits) {
        setModalError(
          `Cannot withdraw more than allocated (${formatPoisha(goal.allocatedMinorUnits)}).`,
        );
        return;
      }
      onWithdrawGoal(goal.id, parsed);
    }

    setActiveModalAction(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col tablet:flex-row tablet:items-center justify-between gap-3">
        <div>
          <h1 className="type-page-title text-[var(--text-primary)]">
            Savings Goals & Allocation
          </h1>
          <p className="type-body text-[var(--text-muted)] mt-1">
            Reserve money for future plans without touching your total balance.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          aria-label="Create new savings goal"
          className="self-start tablet:self-auto inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-colors duration-150 cursor-pointer shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>New Goal</span>
        </button>
      </div>

      {/* Overview Cards (Total Balance vs Available vs Reserved) */}
      <div className="grid grid-cols-1 tablet:grid-cols-3 gap-4">
        <motion.div
          whileHover={{ y: -3 }}
          transition={{ type: "spring", stiffness: 350, damping: 28 }}
          className="artho-card rounded-xl p-5 space-y-1.5"
        >
          <p className="type-eyebrow text-[var(--text-muted)]">TOTAL BALANCE</p>
          <AnimatedNumber
            valuePoisha={totalBalancePoisha}
            data-testid="goals-total-balance"
            className="block text-[24px] font-bold font-mono-tabular text-[var(--text-primary)] leading-tight"
          />
          <p className="type-meta text-[var(--text-muted)]">
            Starting balance + net cash flow
          </p>
        </motion.div>

        <motion.div
          whileHover={{ y: -3 }}
          transition={{ type: "spring", stiffness: 350, damping: 28 }}
          className="artho-card rounded-xl p-5 space-y-1.5"
        >
          <p className="type-eyebrow text-[var(--text-muted)]">AVAILABLE MONEY</p>
          <AnimatedNumber
            valuePoisha={availableBalancePoisha}
            data-testid="goals-available-balance"
            className="block text-[24px] font-bold font-mono-tabular text-[var(--income-fg)] leading-tight"
          />
          <p className="type-meta text-[var(--text-muted)]">
            Free to spend or allocate
          </p>
        </motion.div>

        <motion.div
          whileHover={{ y: -3 }}
          transition={{ type: "spring", stiffness: 350, damping: 28 }}
          className="artho-card rounded-xl p-5 space-y-1.5"
        >
          <p className="type-eyebrow text-[var(--text-muted)]">RESERVED FOR GOALS</p>
          <div className="flex items-baseline justify-between gap-2">
            <AnimatedNumber
              valuePoisha={totalReservedPoisha}
              data-testid="goals-reserved-balance"
              className="block text-[24px] font-bold font-mono-tabular text-[var(--accent-fg)] leading-tight"
            />
            <span className="text-xs font-semibold font-mono-tabular text-[var(--text-muted)]">
              {overallProgressPct}% funded
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full overflow-hidden bg-[var(--surface-subtle)] mt-2">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
              style={{ width: `${overallProgressPct}%` }}
            />
          </div>
        </motion.div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
        {(
          [
            { id: "active", label: "Active" },
            { id: "paused", label: "Paused" },
            { id: "completed", label: "Completed" },
            { id: "all", label: "All Goals" },
          ] as const
        ).map((tab) => {
          const active = filterTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? "bg-[var(--accent)] text-white shadow-xs"
                  : "bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Goals Grid */}
      {filteredGoals.length === 0 ? (
        <div className="artho-card rounded-xl p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl mx-auto flex items-center justify-center bg-[var(--surface-subtle)] text-[var(--text-muted)]">
            <Target className="w-6 h-6" />
          </div>
          <p className="type-feature-title text-[var(--text-primary)]">
            No {filterTab !== "all" ? filterTab : ""} savings goals found
          </p>
          <p className="type-body text-[var(--text-muted)] max-w-sm mx-auto">
            Create a savings goal jar to reserve funds for upcoming purchases and milestones.
          </p>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Goal</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4">
          <AnimatePresence initial={false}>
            {filteredGoals.map((goal, idx) => {
              const progressPct =
                goal.targetMinorUnits > 0
                  ? Math.min(
                      100,
                      Math.round(
                        (goal.allocatedMinorUnits / goal.targetMinorUnits) * 100,
                      ),
                    )
                  : 0;
              const remainingPoisha = Math.max(
                0,
                goal.targetMinorUnits - goal.allocatedMinorUnits,
              );
              const isCompleted = goal.status === "completed" || progressPct >= 100;
              const isPaused = goal.status === "paused";

              return (
                <motion.article
                  key={goal.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{
                    type: "spring",
                    stiffness: 350,
                    damping: 28,
                    delay: Math.min(idx * 0.04, 0.2),
                  }}
                  className={`artho-card rounded-xl p-5 space-y-4 relative transition-all duration-300 hover:shadow-[0_0_25px_rgba(16,185,129,0.15)] ${
                    isPaused ? "opacity-75" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                          {goal.category || "Personal"}
                        </span>
                        {isPaused && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                            Paused
                          </span>
                        )}
                        {isCompleted && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            Completed
                          </span>
                        )}
                      </div>
                      <h3 className="type-feature-title text-[var(--text-primary)] mt-1.5 text-base">
                        {goal.name}
                      </h3>
                      {goal.description && (
                        <p className="type-body text-[var(--text-muted)] text-xs mt-0.5 line-clamp-2">
                          {goal.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onTogglePauseGoal(goal.id)}
                        aria-label={isPaused ? "Resume goal" : "Pause goal"}
                        title={isPaused ? "Resume goal" : "Pause goal"}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                      >
                        {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(goal)}
                        aria-label="Edit goal"
                        title="Edit goal"
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTargetGoal(goal)}
                        aria-label="Delete goal"
                        title="Delete goal"
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--expense-fg)] hover:bg-[var(--expense-soft)] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {goal.targetDateIso && (
                    <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Target date: {formatDisplayDate(goal.targetDateIso)}</span>
                    </div>
                  )}

                  {/* Progress Bar & Figures */}
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                        {formatPoisha(goal.allocatedMinorUnits)}
                      </span>
                      <span className="font-mono-tabular text-[var(--text-muted)]">
                        Target: {formatPoisha(goal.targetMinorUnits)} ({progressPct}%)
                      </span>
                    </div>

                    <div className="w-full h-2 rounded-full overflow-hidden bg-[var(--surface-subtle)]">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${progressPct}%` }}
                        transition={{ type: "spring", stiffness: 220, damping: 26 }}
                        className="h-full rounded-full"
                        style={{
                          backgroundColor: isCompleted
                            ? "var(--income-fg)"
                            : "var(--accent)",
                        }}
                      />
                    </div>

                    <p className="type-meta text-[var(--text-muted)]">
                      {remainingPoisha > 0
                        ? `${formatPoisha(remainingPoisha)} remaining to reach target`
                        : "Target fully funded!"}
                    </p>
                  </div>

                  {/* Allocate / Withdraw Action Buttons */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--divider-subtle)]">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isPaused}
                        onClick={() => handleOpenActionModal("allocate", goal)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          !isPaused
                            ? "bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
                            : "bg-[var(--surface-subtle)] text-[var(--text-muted)] cursor-not-allowed opacity-60"
                        }`}
                      >
                        Allocate Money
                      </button>

                      <button
                        type="button"
                        disabled={goal.allocatedMinorUnits <= 0}
                        onClick={() => handleOpenActionModal("withdraw", goal)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                          goal.allocatedMinorUnits > 0
                            ? "border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                            : "border-[var(--border-subtle)] text-[var(--text-muted)] cursor-not-allowed opacity-60"
                        }`}
                      >
                        Withdraw
                      </button>
                    </div>

                    {!isCompleted && progressPct >= 100 && (
                      <button
                        type="button"
                        onClick={() => onCompleteGoal(goal.id)}
                        className="text-xs font-semibold text-[var(--income-fg)] hover:underline cursor-pointer"
                      >
                        Mark Complete
                      </button>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Allocation / Goal History Section */}
      <section aria-label="Goal activity history" className="artho-card rounded-xl p-5 space-y-4 mt-8">
        <div>
          <h2 className="type-section-heading text-[var(--text-primary)]">
            Savings Activity History
          </h2>
          <p className="type-body text-[var(--text-muted)] mt-0.5">
            Independent log of goal creations, allocations, and withdrawals (does not affect expense reports).
          </p>
        </div>

        {(!goalHistory || goalHistory.length === 0) ? (
          <p className="type-body text-[var(--text-muted)] py-4 text-center">
            No savings goal activity recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-[var(--divider-subtle)]">
            {goalHistory.map((hist) => {
              const isAlloc = hist.actionType === "ALLOCATED";
              const isWith = hist.actionType === "WITHDRAWN";
              const isCreate = hist.actionType === "CREATED";

              return (
                <div key={hist.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--surface-subtle)] text-[var(--text-muted)] shrink-0 font-bold text-xs font-mono-tabular">
                      {isAlloc ? "+" : isWith ? "−" : "•"}
                    </span>
                    <div className="min-w-0">
                      <p className="type-tx-title text-[var(--text-primary)] truncate">
                        <span className="font-semibold">{hist.goalName}</span> ·{" "}
                        <span className="capitalize">{hist.actionType.toLowerCase()}</span>
                      </p>
                      <p className="type-meta text-[var(--text-muted)]">
                        {formatDisplayDate(hist.dateIso)}
                      </p>
                    </div>
                  </div>

                  {hist.amountPoisha !== undefined && hist.amountPoisha > 0 && (
                    <span
                      className="text-xs font-semibold font-mono-tabular whitespace-nowrap"
                      style={{
                        color: isAlloc
                          ? "var(--income-fg)"
                          : isWith
                            ? "var(--expense-fg)"
                            : "var(--text-primary)",
                      }}
                    >
                      {isAlloc
                        ? `+${formatPoisha(hist.amountPoisha)}`
                        : isWith
                          ? `−${formatPoisha(hist.amountPoisha)}`
                          : formatPoisha(hist.amountPoisha)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ================================================================== */}
      {/* CREATE GOAL MODAL                                                  */}
      {/* ================================================================== */}
      <AnimatePresence>
        {showCreateModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Create savings goal"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onSubmit={handleCreateSubmit}
              className="artho-card rounded-2xl p-6 max-w-md w-full space-y-4 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="type-section-heading text-[var(--text-primary)]">
                  Create Savings Goal
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label htmlFor="create-name" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Goal Name *
                  </label>
                  <input
                    id="create-name"
                    type="text"
                    value={createName}
                    onChange={(e) => {
                      setCreateName(e.target.value);
                      setCreateError(null);
                    }}
                    placeholder="e.g. New Laptop"
                    maxLength={50}
                    className="w-full px-3.5 py-2 rounded-lg text-sm border text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                    style={{
                      backgroundColor: "var(--input-bg)",
                      borderColor: "var(--input-border)",
                    }}
                  />
                </div>

                <div>
                  <label htmlFor="create-target" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Target Amount (BDT) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono-tabular font-semibold text-[var(--text-muted)]">
                      ৳
                    </span>
                    <input
                      id="create-target"
                      type="text"
                      inputMode="decimal"
                      value={createTarget}
                      onChange={(e) => {
                        setCreateTarget(e.target.value);
                        setCreateError(null);
                      }}
                      placeholder="50000"
                      className="w-full pl-8 pr-4 py-2 rounded-lg text-sm font-mono-tabular border text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                      style={{
                        backgroundColor: "var(--input-bg)",
                        borderColor: "var(--input-border)",
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 tablet:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="create-category" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                      Category
                    </label>
                    <select
                      id="create-category"
                      value={createCategory}
                      onChange={(e) => setCreateCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-sm border text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                      style={{
                        backgroundColor: "var(--input-bg)",
                        borderColor: "var(--input-border)",
                      }}
                    >
                      {GOAL_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="create-date" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                      Target Date (Optional)
                    </label>
                    <input
                      id="create-date"
                      type="date"
                      value={createDate}
                      onChange={(e) => setCreateDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-sm border text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                      style={{
                        backgroundColor: "var(--input-bg)",
                        borderColor: "var(--input-border)",
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="create-desc" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Description (Optional)
                  </label>
                  <textarea
                    id="create-desc"
                    value={createDesc}
                    onChange={(e) => setCreateDesc(e.target.value)}
                    placeholder="Notes or model specifications..."
                    rows={2}
                    className="w-full px-3 py-2 rounded-lg text-sm border text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                    style={{
                      backgroundColor: "var(--input-bg)",
                      borderColor: "var(--input-border)",
                    }}
                  />
                </div>

                {createError && (
                  <p role="alert" className="type-meta font-medium text-[var(--expense-fg)]">
                    {createError}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  Create Goal
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* ================================================================== */}
      {/* EDIT GOAL MODAL                                                    */}
      {/* ================================================================== */}
      <AnimatePresence>
        {editingGoal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Edit savings goal"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onSubmit={handleEditSubmit}
              className="artho-card rounded-2xl p-6 max-w-md w-full space-y-4 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="type-section-heading text-[var(--text-primary)]">
                  Edit Savings Goal
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingGoal(null)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label htmlFor="edit-name" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Goal Name *
                  </label>
                  <input
                    id="edit-name"
                    type="text"
                    value={editName}
                    onChange={(e) => {
                      setEditName(e.target.value);
                      setEditError(null);
                    }}
                    maxLength={50}
                    className="w-full px-3.5 py-2 rounded-lg text-sm border text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                    style={{
                      backgroundColor: "var(--input-bg)",
                      borderColor: "var(--input-border)",
                    }}
                  />
                </div>

                <div>
                  <label htmlFor="edit-target" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Target Amount (BDT) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono-tabular font-semibold text-[var(--text-muted)]">
                      ৳
                    </span>
                    <input
                      id="edit-target"
                      type="text"
                      inputMode="decimal"
                      value={editTarget}
                      onChange={(e) => {
                        setEditTarget(e.target.value);
                        setEditError(null);
                      }}
                      className="w-full pl-8 pr-4 py-2 rounded-lg text-sm font-mono-tabular border text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                      style={{
                        backgroundColor: "var(--input-bg)",
                        borderColor: "var(--input-border)",
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 tablet:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="edit-category" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                      Category
                    </label>
                    <select
                      id="edit-category"
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-sm border text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                      style={{
                        backgroundColor: "var(--input-bg)",
                        borderColor: "var(--input-border)",
                      }}
                    >
                      {GOAL_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="edit-date" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                      Target Date
                    </label>
                    <input
                      id="edit-date"
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg text-sm border text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                      style={{
                        backgroundColor: "var(--input-bg)",
                        borderColor: "var(--input-border)",
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="edit-desc" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Description
                  </label>
                  <textarea
                    id="edit-desc"
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    rows={2}
                    className="w-full px-3 py-2 rounded-lg text-sm border text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                    style={{
                      backgroundColor: "var(--input-bg)",
                      borderColor: "var(--input-border)",
                    }}
                  />
                </div>

                {editError && (
                  <p role="alert" className="type-meta font-medium text-[var(--expense-fg)]">
                    {editError}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingGoal(null)}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* ================================================================== */}
      {/* ALLOCATE / WITHDRAW MODAL                                          */}
      {/* ================================================================== */}
      <AnimatePresence>
        {activeModalAction && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${activeModalAction.type} money for goal`}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onSubmit={handleActionSubmit}
              className="artho-card rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="type-section-heading text-[var(--text-primary)] capitalize">
                  {activeModalAction.type} Money
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveModalAction(null)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <p className="type-body text-[var(--text-muted)] text-xs">
                  Goal: <strong className="text-[var(--text-primary)]">{activeModalAction.goal.name}</strong>
                </p>

                <div className="p-3 rounded-xl bg-[var(--surface-subtle)] space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Available Balance:</span>
                    <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                      {formatPoisha(availableBalancePoisha)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Currently Allocated:</span>
                    <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                      {formatPoisha(activeModalAction.goal.allocatedMinorUnits)}
                    </span>
                  </div>
                </div>

                <div>
                  <label htmlFor="action-amount" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Amount to {activeModalAction.type} (BDT) *
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono-tabular font-semibold text-[var(--text-muted)]">
                      ৳
                    </span>
                    <input
                      id="action-amount"
                      type="text"
                      inputMode="decimal"
                      value={modalAmountInput}
                      onChange={(e) => {
                        setModalAmountInput(e.target.value);
                        setModalError(null);
                      }}
                      className="w-full pl-8 pr-4 py-2 rounded-lg text-sm font-mono-tabular border text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                      style={{
                        backgroundColor: "var(--input-bg)",
                        borderColor: "var(--input-border)",
                      }}
                    />
                  </div>
                </div>

                {modalError && (
                  <p role="alert" className="type-meta font-medium text-[var(--expense-fg)]">
                    {modalError}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveModalAction(null)}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] cursor-pointer capitalize"
                >
                  Confirm {activeModalAction.type}
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* ================================================================== */}
      {/* DELETE GOAL CONFIRMATION DIALOG                                    */}
      {/* ================================================================== */}
      <AnimatePresence>
        {deleteTargetGoal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Confirm goal deletion"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="artho-card rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl text-center"
            >
              <div className="w-12 h-12 rounded-full mx-auto flex items-center justify-center bg-rose-500/10 text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-6 h-6" />
              </div>

              <div className="space-y-1">
                <h2 className="type-section-heading text-[var(--text-primary)]">
                  Delete "{deleteTargetGoal.name}"?
                </h2>
                <p className="type-body text-[var(--text-muted)] text-xs">
                  {deleteTargetGoal.allocatedMinorUnits > 0 ? (
                    <>
                      Its remaining allocation of{" "}
                      <strong className="text-[var(--text-primary)]">
                        {formatPoisha(deleteTargetGoal.allocatedMinorUnits)}
                      </strong>{" "}
                      will be returned to your available balance.
                    </>
                  ) : (
                    "This goal has no active allocation."
                  )}
                </p>
              </div>

              <div className="flex justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteTargetGoal(null)}
                  className="px-4 py-2 rounded-lg text-xs font-medium border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDeleteGoal(deleteTargetGoal.id);
                    setDeleteTargetGoal(null);
                  }}
                  className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer"
                >
                  Confirm Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
