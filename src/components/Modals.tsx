import React, { useEffect, useState } from "react";
import { AlertTriangle, Check, Plus, X } from "lucide-react";
import { ARTHO_LOGO_PRIMARY, GHIBLI_ONBOARDING_COTTAGE } from "../constants/assets";
import {
  AccountRecord,
  CurrencyCode,
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  TransactionRecord,
  TransactionType,
} from "../types/ledger";
import {
  LedgerTotals,
  getTodayDateIso,
  validateProfileName,
  validateStartingBalance,
  validateTransactionInput,
} from "../utils/finance";
import {
  formatMultiCurrencyMinor,
  formatPoisha,
  formatPoishaPlainInput,
  getCurrencySymbol,
} from "../utils/money";
import { generateId } from "../utils/storage";

/* -------------------------------------------------------------------------- */
/*  Shared Modal Backdrop Wrapper                                             */
/* -------------------------------------------------------------------------- */
interface ModalShellProps {
  titleId: string;
  onClose?: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}

const ModalShell: React.FC<ModalShellProps> = ({
  titleId,
  onClose,
  maxWidthClass = "max-w-md",
  children,
}) => {
  useEffect(() => {
    if (!onClose) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs overflow-y-auto"
      onMouseDown={(e) => {
        if (onClose && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full ${maxWidthClass} rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] overflow-hidden shadow-2xl my-auto`}
      >
        {children}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  1. OnboardingDialog (First-Time Setup)                                    */
/* -------------------------------------------------------------------------- */
interface OnboardingDialogProps {
  onComplete: (profileName: string, startingBalancePoisha: number) => void;
  onSkip: () => void;
  logoUrl?: string;
}

export const OnboardingDialog: React.FC<OnboardingDialogProps> = ({
  onComplete,
  onSkip,
  logoUrl,
}) => {
  const [imgError, setImgError] = useState(false);
  const [name, setName] = useState("");
  const [startingBalance, setStartingBalance] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nameErr = validateProfileName(name);
    if (nameErr) {
      setError(nameErr);
      return;
    }
    const balRes = validateStartingBalance(startingBalance);
    if (!balRes.valid || resInvalid(balRes.poisha)) {
      setError(balRes.error ?? "Enter a valid opening balance in BDT.");
      return;
    }
    setError(null);
    onComplete(name.trim(), balRes.poisha!);
  };

  return (
    <ModalShell titleId="onboarding-title" maxWidthClass="max-w-lg">
      {/* 132px framed banner */}
      <div className="relative h-[132px] m-3 mb-0 rounded-lg overflow-hidden bg-[#15182B]">
        {!imgError && (
          <img
            src={GHIBLI_ONBOARDING_COTTAGE}
            alt="Cozy cottage on a twilight hillside"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        )}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#111322]/90 via-[#111322]/35 to-transparent"
          aria-hidden="true"
        />
        <div className="absolute bottom-3 left-4 right-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0 bg-white p-0.5 border border-white/20 shadow-md flex items-center justify-center">
            <img
              src={logoUrl || ARTHO_LOGO_PRIMARY}
              alt="Artho Logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain rounded-lg"
            />
          </div>
          <div>
            <h2
              id="onboarding-title"
              className="font-display text-lg font-bold tracking-tight text-white leading-tight"
            >
              Welcome to Artho
            </h2>
            <p className="type-meta text-white/75 mt-0.5">
              Personal Finance · Local BDT Ledger
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <p className="type-body text-[var(--text-muted)]">
          Stored locally in your browser. Display name and opening BDT balance
          are optional.
        </p>

        <div>
          <label
            htmlFor="setup-profile-name"
            className="block type-label font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Display Name (optional)
          </label>
          <input
            id="setup-profile-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            maxLength={45}
            placeholder="e.g. Aria"
            className="w-full px-3.5 py-2.5 rounded-lg text-sm border text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            style={{
              backgroundColor: "var(--input-bg)",
              borderColor: "var(--input-border)",
            }}
          />
        </div>

        <div>
          <label
            htmlFor="setup-starting-balance"
            className="block type-label font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Opening Starting Balance in BDT (optional)
          </label>
          <div className="relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono-tabular font-semibold text-[var(--text-muted)]">
              ৳
            </span>
            <input
              id="setup-starting-balance"
              type="text"
              inputMode="decimal"
              value={startingBalance}
              onChange={(e) => {
                setStartingBalance(e.target.value);
                setError(null);
              }}
              placeholder="0.00"
              className="w-full pl-8 pr-4 py-2.5 rounded-lg text-sm font-mono-tabular border text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              style={{
                backgroundColor: "var(--input-bg)",
                borderColor: "var(--input-border)",
              }}
            />
          </div>
          <p className="type-meta text-[var(--text-muted)] mt-1">
            Counted in Available Balance, excluded from Income.
          </p>
        </div>

        {error && (
          <p role="alert" className="text-xs font-medium text-[var(--expense-fg)]">
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onSkip}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
          >
            Skip for now
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
          >
            Start Using Artho
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

function resInvalid(poisha: number | undefined): boolean {
  return poisha === undefined;
}

/* -------------------------------------------------------------------------- */
/*  2. TransactionModal (Add / Edit with Idempotency Token)                   */
/* -------------------------------------------------------------------------- */
interface TransactionModalProps {
  mode: "add" | "edit";
  initialType: TransactionType;
  editingTransaction: TransactionRecord | null;
  accounts?: AccountRecord[];
  defaultAccountId?: string;
  customExpenseCategories: string[];
  customIncomeCategories: string[];
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    accountId: string;
    currency: CurrencyCode;
    type: TransactionType;
    amountPoisha: number;
    description: string;
    category: string;
    dateIso: string;
    submissionToken: string;
  }) => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  mode,
  initialType,
  editingTransaction,
  accounts = [],
  defaultAccountId,
  customExpenseCategories,
  customIncomeCategories,
  onClose,
  onSave,
}) => {
  const [submissionToken] = useState(() => generateId("sub"));
  const activeAccounts = accounts.filter((a) => !a.archived);
  const selectableAccounts =
    editingTransaction &&
    !activeAccounts.some((a) => a.id === editingTransaction.accountId)
      ? [
          ...activeAccounts,
          ...accounts.filter((a) => a.id === editingTransaction.accountId),
        ]
      : activeAccounts;
  const fallbackAccountId =
    editingTransaction?.accountId ??
    defaultAccountId ??
    selectableAccounts[0]?.id ??
    "acc_primary_bdt";
  const [accountId, setAccountId] = useState<string>(fallbackAccountId);
  const selectedAccount = accounts.find((a) => a.id === accountId);
  const selectedCurrency: CurrencyCode =
    selectedAccount?.currency ?? editingTransaction?.currency ?? "BDT";
  const currencySymbol = getCurrencySymbol(selectedCurrency);

  const [type, setType] = useState<TransactionType>(
    editingTransaction ? editingTransaction.type : initialType,
  );
  const [amountRaw, setAmountRaw] = useState(
    editingTransaction
      ? formatPoishaPlainInput(editingTransaction.amountPoisha)
      : "",
  );
  const [description, setDescription] = useState(
    editingTransaction ? editingTransaction.description : "",
  );
  const [category, setCategory] = useState(
    editingTransaction
      ? editingTransaction.category
      : initialType === "INCOME"
        ? "Salary"
        : "Food & Dining",
  );
  const [dateIso, setDateIso] = useState(
    editingTransaction ? editingTransaction.dateIso : getTodayDateIso(),
  );
  const [customCategoryDraft, setCustomCategoryDraft] = useState("");
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [errors, setErrors] = useState<{
    amount?: string;
    description?: string;
    category?: string;
    dateIso?: string;
  }>({});

  const baseCategories =
    type === "EXPENSE" ? DEFAULT_EXPENSE_CATEGORIES : DEFAULT_INCOME_CATEGORIES;
  const customCategories =
    type === "EXPENSE" ? customExpenseCategories : customIncomeCategories;

  const mergedCategories = Array.from(
    new Set([
      ...baseCategories,
      ...customCategories,
      ...(category.trim() ? [category.trim()] : []),
    ]),
  );

  const handleTypeSwitch = (nextType: TransactionType) => {
    setType(nextType);
    const nextList =
      nextType === "EXPENSE"
        ? [...DEFAULT_EXPENSE_CATEGORIES, ...customExpenseCategories]
        : [...DEFAULT_INCOME_CATEGORIES, ...customIncomeCategories];
    if (!nextList.includes(category)) {
      setCategory(nextType === "INCOME" ? "Salary" : "Food & Dining");
    }
  };

  const handleApplyCustomCategory = () => {
    const trimmed = customCategoryDraft.trim();
    if (!trimmed) return;
    if (trimmed.length > 40) {
      setErrors((prev) => ({
        ...prev,
        category: "Category must be 40 characters or fewer.",
      }));
      return;
    }
    setCategory(trimmed);
    setCustomCategoryDraft("");
    setShowCustomInput(false);
    setErrors((prev) => ({ ...prev, category: undefined }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateTransactionInput({
      amountRaw,
      description,
      category,
      dateIso,
      currency: selectedCurrency,
    });
    if (!validation.valid || validation.amountPoisha === undefined) {
      setErrors(validation.errors);
      return;
    }
    onSave({
      id: editingTransaction?.id,
      accountId,
      currency: selectedCurrency,
      type,
      amountPoisha: validation.amountPoisha,
      description: description.trim(),
      category: category.trim(),
      dateIso,
      submissionToken,
    });
  };

  return (
    <ModalShell
      titleId="tx-modal-title"
      onClose={onClose}
      maxWidthClass="max-w-lg"
    >
      <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-[var(--divider-subtle)]">
        <h2
          id="tx-modal-title"
          className="type-feature-title text-[var(--text-primary)]"
        >
          {mode === "edit" ? "Edit Transaction" : "Add Transaction"}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close transaction dialog"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        {/* Type Segmented Switch */}
        <div
          role="group"
          aria-label="Transaction type"
          className="grid grid-cols-2 gap-1.5 p-1 rounded-lg border"
          style={{
            backgroundColor: "var(--surface-subtle)",
            borderColor: "var(--border-subtle)",
          }}
        >
          <button
            type="button"
            onClick={() => handleTypeSwitch("EXPENSE")}
            className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              type === "EXPENSE"
                ? "bg-[#C93244] text-white"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            Expense
          </button>
          <button
            type="button"
            onClick={() => handleTypeSwitch("INCOME")}
            className={`py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              type === "INCOME"
                ? "bg-[#0B7D5F] text-white"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            Income
          </button>
        </div>

        {/* Account Selector (shown when multiple accounts exist) */}
        {selectableAccounts.length > 1 && (
          <div>
            <label
              htmlFor="tx-account"
              className="block type-label font-semibold text-[var(--text-primary)] mb-1.5"
            >
              Account
            </label>
            <select
              id="tx-account"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg text-sm border text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              style={{
                backgroundColor: "var(--input-bg)",
                borderColor: "var(--input-border)",
              }}
            >
              {selectableAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.currency})
                  {acc.archived ? " — Archived" : ""}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Amount + Date */}
        <div className="grid grid-cols-1 tablet:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="tx-amount"
              className="block type-label font-semibold text-[var(--text-primary)] mb-1.5"
            >
              Amount ({selectedCurrency})
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono-tabular font-semibold text-[var(--text-muted)]">
                {currencySymbol}
              </span>
              <input
                id="tx-amount"
                type="text"
                inputMode="decimal"
                value={amountRaw}
                onChange={(e) => {
                  setAmountRaw(e.target.value);
                  setErrors((p) => ({ ...p, amount: undefined }));
                }}
                placeholder="0.00"
                className="w-full pl-8 pr-4 py-2.5 rounded-lg text-sm font-mono-tabular border text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                style={{
                  backgroundColor: "var(--input-bg)",
                  borderColor: "var(--input-border)",
                }}
              />
            </div>
            {errors.amount && (
              <p role="alert" className="type-meta text-[var(--expense-fg)] mt-1">
                {errors.amount}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="tx-date"
              className="block type-label font-semibold text-[var(--text-primary)] mb-1.5"
            >
              Date
            </label>
            <input
              id="tx-date"
              type="date"
              value={dateIso}
              onChange={(e) => {
                setDateIso(e.target.value);
                setErrors((p) => ({ ...p, dateIso: undefined }));
              }}
              className="w-full px-3.5 py-2.5 rounded-lg text-sm border text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              style={{
                backgroundColor: "var(--input-bg)",
                borderColor: "var(--input-border)",
              }}
            />
            {errors.dateIso && (
              <p role="alert" className="type-meta text-[var(--expense-fg)] mt-1">
                {errors.dateIso}
              </p>
            )}
          </div>
        </div>

        {/* Description */}
        <div>
          <label
            htmlFor="tx-description"
            className="block type-label font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Description
          </label>
          <input
            id="tx-description"
            type="text"
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setErrors((p) => ({ ...p, description: undefined }));
            }}
            maxLength={125}
            placeholder={
              type === "INCOME"
                ? "e.g. Monthly Salary"
                : "e.g. Lunch at Dhanmondi"
            }
            className="w-full px-3.5 py-2.5 rounded-lg text-sm border text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            style={{
              backgroundColor: "var(--input-bg)",
              borderColor: "var(--input-border)",
            }}
          />
          {errors.description && (
            <p role="alert" className="type-meta text-[var(--expense-fg)] mt-1">
              {errors.description}
            </p>
          )}
        </div>

        {/* Category Choices + Custom Category */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="type-label font-semibold text-[var(--text-primary)]">
              Category
            </span>
            <button
              type="button"
              onClick={() => setShowCustomInput((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-fg)] hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Custom category</span>
            </button>
          </div>

          {showCustomInput && (
            <div className="flex gap-2">
              <input
                type="text"
                value={customCategoryDraft}
                onChange={(e) => setCustomCategoryDraft(e.target.value)}
                maxLength={42}
                placeholder="Enter category name"
                aria-label="New custom category name"
                className="flex-1 px-3 py-2 rounded-lg text-xs border text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                style={{
                  backgroundColor: "var(--input-bg)",
                  borderColor: "var(--input-border)",
                }}
              />
              <button
                type="button"
                onClick={handleApplyCustomCategory}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
              >
                Use
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5 max-h-[120px] overflow-y-auto py-0.5">
            {mergedCategories.map((cat) => {
              const selected = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    setErrors((p) => ({ ...p, category: undefined }));
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    selected
                      ? "bg-[var(--accent)] border-[var(--accent)] text-white"
                      : "border-[var(--input-border)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {errors.category && (
            <p role="alert" className="text-xs text-[var(--expense-fg)]">
              {errors.category}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[var(--divider-subtle)]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
          >
            {mode === "edit" ? "Save Changes" : "Save Entry"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* -------------------------------------------------------------------------- */
/*  3. DeleteConfirmDialog                                                    */
/* -------------------------------------------------------------------------- */
interface DeleteConfirmDialogProps {
  transaction: TransactionRecord;
  onCancel: () => void;
  onConfirm: () => void;
}

export const DeleteConfirmDialog: React.FC<DeleteConfirmDialogProps> = ({
  transaction,
  onCancel,
  onConfirm,
}) => {
  return (
    <ModalShell
      titleId="delete-tx-title"
      onClose={onCancel}
      maxWidthClass="max-w-sm"
    >
      <div className="p-5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg shrink-0 flex items-center justify-center bg-[var(--expense-soft)] text-[var(--expense-fg)]">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2
              id="delete-tx-title"
              className="type-feature-title text-[var(--text-primary)]"
            >
              Delete Transaction?
            </h2>
            <p className="type-body text-[var(--text-muted)] mt-1">
              This will permanently remove{" "}
              <span className="font-semibold text-[var(--text-primary)]">
                {transaction.description}
              </span>{" "}
              (
              <span className="font-mono-tabular font-medium text-[var(--text-primary)]">
                {formatMultiCurrencyMinor(transaction.amountPoisha, transaction.currency)}
              </span>
              ) from your local ledger.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[#C93244] hover:bg-[#B42839] cursor-pointer"
          >
            Delete
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

/* -------------------------------------------------------------------------- */
/*  4. BdtInfoModal                                                           */
/* -------------------------------------------------------------------------- */
export const BdtInfoModal: React.FC<{ onClose: () => void }> = ({
  onClose,
}) => (
  <ModalShell
    titleId="bdt-info-title"
    onClose={onClose}
    maxWidthClass="max-w-sm"
  >
    <div className="p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2
            id="bdt-info-title"
            className="type-feature-title text-[var(--text-primary)]"
          >
            Bangladeshi Taka (BDT)
          </h2>
          <p className="type-meta font-mono-tabular text-[var(--text-muted)] mt-0.5">
            ৳ · 1 BDT = 100 poisha
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close currency info"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <p className="type-body text-[var(--text-muted)]">
        Artho stores balances and transactions using exact integer minor-unit
        arithmetic with zero floating-point rounding drift.
      </p>
      <div className="flex justify-end pt-1">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>
  </ModalShell>
);

/* -------------------------------------------------------------------------- */
/*  5. LedgerStatusModal                                                      */
/* -------------------------------------------------------------------------- */
interface LedgerStatusModalProps {
  accountName: string;
  transactionCount: number;
  ledgerTotals: LedgerTotals;
  onClose: () => void;
}

export const LedgerStatusModal: React.FC<LedgerStatusModalProps> = ({
  accountName,
  transactionCount,
  ledgerTotals,
  onClose,
}) => (
  <ModalShell
    titleId="ledger-status-title"
    onClose={onClose}
    maxWidthClass="max-w-sm"
  >
    <div className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h2
          id="ledger-status-title"
          className="type-feature-title text-[var(--text-primary)]"
        >
          Ledger Summary
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close ledger status"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-2 type-label">
        <div className="flex justify-between py-1.5 border-b border-[var(--divider-subtle)]">
          <span className="text-[var(--text-muted)]">Account</span>
          <span className="font-semibold text-[var(--text-primary)]">
            {accountName} (BDT)
          </span>
        </div>
        <div className="flex justify-between py-1.5 border-b border-[var(--divider-subtle)]">
          <span className="text-[var(--text-muted)]">Recorded Entries</span>
          <span className="font-semibold font-mono-tabular text-[var(--text-primary)]">
            {transactionCount}
          </span>
        </div>
        <div className="flex justify-between py-1.5 border-b border-[var(--divider-subtle)]">
          <span className="text-[var(--text-muted)]">Opening Balance</span>
          <span className="font-semibold font-mono-tabular text-[var(--text-primary)]">
            {formatPoisha(ledgerTotals.startingBalancePoisha)}
          </span>
        </div>
        <div className="flex justify-between py-1.5 border-b border-[var(--divider-subtle)]">
          <span className="text-[var(--text-muted)]">All-Time Income</span>
          <span
            className="font-semibold font-mono-tabular"
            style={{ color: "var(--income-fg)" }}
          >
            {formatPoisha(ledgerTotals.totalIncomePoisha)}
          </span>
        </div>
        <div className="flex justify-between py-1.5 border-b border-[var(--divider-subtle)]">
          <span className="text-[var(--text-muted)]">All-Time Expenses</span>
          <span
            className="font-semibold font-mono-tabular"
            style={{ color: "var(--expense-fg)" }}
          >
            {formatPoisha(ledgerTotals.totalExpensePoisha)}
          </span>
        </div>
        <div className="flex justify-between py-1.5">
          <span className="font-semibold text-[var(--text-primary)]">
            Available Balance
          </span>
          <span className="font-semibold font-mono-tabular text-[var(--text-primary)]">
            {formatPoisha(ledgerTotals.availableBalancePoisha)}
          </span>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  </ModalShell>
);

/* -------------------------------------------------------------------------- */
/*  6. ProfileNameModal                                                       */
/* -------------------------------------------------------------------------- */
interface ProfileNameModalProps {
  currentName: string;
  onSave: (name: string) => void;
  onClose: () => void;
}

export const ProfileNameModal: React.FC<ProfileNameModalProps> = ({
  currentName,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(currentName);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateProfileName(name);
    if (err) {
      setError(err);
      return;
    }
    onSave(name.trim());
    onClose();
  };

  return (
    <ModalShell
      titleId="profile-modal-title"
      onClose={onClose}
      maxWidthClass="max-w-sm"
    >
      <form onSubmit={handleSubmit} className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2
            id="profile-modal-title"
            className="type-feature-title text-[var(--text-primary)]"
          >
            Greeting Profile
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <label
            htmlFor="quick-profile-name"
            className="block type-label font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Display Name
          </label>
          <input
            id="quick-profile-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            maxLength={45}
            placeholder="e.g. Aria"
            className="w-full px-3.5 py-2.5 rounded-lg text-sm border text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            style={{
              backgroundColor: "var(--input-bg)",
              borderColor: "var(--input-border)",
            }}
          />
          {error && (
            <p role="alert" className="type-meta text-[var(--expense-fg)] mt-1">
              {error}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

/* -------------------------------------------------------------------------- */
/*  7. CorruptRecoveryDialog                                                  */
/* -------------------------------------------------------------------------- */
interface CorruptRecoveryDialogProps {
  backupKey: string | null;
  onDismiss: () => void;
}

export const CorruptRecoveryDialog: React.FC<CorruptRecoveryDialogProps> = ({
  backupKey,
  onDismiss,
}) => (
  <ModalShell
    titleId="recovery-dialog-title"
    onClose={onDismiss}
    maxWidthClass="max-w-md"
  >
    <div className="p-5 space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg shrink-0 flex items-center justify-center bg-[#F3B74B]/20 text-[#B8720C] dark:text-[#F5B942]">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div>
          <h2
            id="recovery-dialog-title"
            className="type-feature-title text-[var(--text-primary)]"
          >
            Local Ledger Recovered
          </h2>
          <p className="type-body text-[var(--text-muted)] mt-1">
            Previous browser storage data could not be parsed. Raw data was
            backed up under{" "}
            <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
              {backupKey ?? "artho_ledger_corrupt_bak"}
            </span>{" "}
            and a clean local ledger was initialized.
          </p>
        </div>
      </div>
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onDismiss}
          className="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
        >
          Continue
        </button>
      </div>
    </div>
  </ModalShell>
);
