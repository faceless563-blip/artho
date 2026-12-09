import React, { useMemo, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowLeftRight,
  Plus,
  RefreshCw,
  Wallet,
  X,
} from "lucide-react";
import {
  AccountRecord,
  AccountType,
  CurrencyCode,
  CurrencyExchangeRecord,
  SUPPORTED_CURRENCIES,
  TransactionRecord,
  TransferRecord,
} from "../types/ledger";
import { formatDisplayDate, getTodayDateIso } from "../utils/finance";
import {
  formatMultiCurrencyMinor,
  getCurrencySymbol,
  parseAmountToMinorUnits,
  parsePositiveAmountToMinorUnits,
} from "../utils/money";

interface AccountsViewProps {
  accounts: AccountRecord[];
  activeAccountId: string;
  transactions: TransactionRecord[];
  transfers: TransferRecord[];
  currencyExchanges: CurrencyExchangeRecord[];
  onSelectActiveAccount: (accountId: string) => void;
  onCreateAccount: (payload: {
    name: string;
    currency: CurrencyCode;
    accountType: AccountType;
    startingBalanceMinorUnits: number;
    description?: string;
  }) => void;
  onToggleArchiveAccount: (accountId: string) => void;
  onRecordTransfer: (payload: {
    sourceAccountId: string;
    destinationAccountId: string;
    amountMinorUnits: number;
    description?: string;
    dateIso: string;
  }) => void;
  onRecordExchange: (payload: {
    sourceAccountId: string;
    destinationAccountId: string;
    sourceAmountMinorUnits: number;
    destinationAmountMinorUnits: number;
    dateIso: string;
  }) => void;
}

const ACCOUNT_TYPES: AccountType[] = [
  "Bank account",
  "Cash",
  "Mobile wallet",
  "Card",
  "Savings",
  "Other",
];

function computeAccountBalanceMinor(
  account: AccountRecord,
  transactions: readonly TransactionRecord[],
  transfers: readonly TransferRecord[],
  exchanges: readonly CurrencyExchangeRecord[],
): number {
  let balance =
    account.startingBalanceMinorUnits ?? account.startingBalancePoisha ?? 0;

  for (const tx of transactions) {
    if (tx.accountId === account.id) {
      balance += tx.type === "INCOME" ? tx.amountPoisha : -tx.amountPoisha;
    }
  }
  for (const tr of transfers) {
    if (tr.destinationAccountId === account.id) balance += tr.amountMinorUnits;
    if (tr.sourceAccountId === account.id) balance -= tr.amountMinorUnits;
  }
  for (const ex of exchanges) {
    if (ex.destinationAccountId === account.id) {
      balance += ex.destinationAmountMinorUnits;
    }
    if (ex.sourceAccountId === account.id) {
      balance -= ex.sourceAmountMinorUnits;
    }
  }
  return balance;
}

export const AccountsView: React.FC<AccountsViewProps> = ({
  accounts,
  activeAccountId,
  transactions,
  transfers,
  currencyExchanges,
  onSelectActiveAccount,
  onCreateAccount,
  onToggleArchiveAccount,
  onRecordTransfer,
  onRecordExchange,
}) => {
  const [selectedCurrencyFilter, setSelectedCurrencyFilter] =
    useState<CurrencyCode | "ALL">("ALL");
  const [showArchived, setShowArchived] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [accName, setAccName] = useState("");
  const [accCurrency, setAccCurrency] = useState<CurrencyCode>("BDT");
  const [accType, setAccType] = useState<AccountType>("Bank account");
  const [accStarting, setAccStarting] = useState("");
  const [accError, setAccError] = useState<string | null>(null);

  const [showTransferModal, setShowTransferModal] = useState(false);
  const [trFromId, setTrFromId] = useState("");
  const [trToId, setTrToId] = useState("");
  const [trAmount, setTrAmount] = useState("");
  const [trDesc, setTrDesc] = useState("");
  const [trDate, setTrDate] = useState(() => getTodayDateIso());
  const [trError, setTrError] = useState<string | null>(null);

  const [showExchangeModal, setShowExchangeModal] = useState(false);
  const [exFromId, setExFromId] = useState("");
  const [exToId, setExToId] = useState("");
  const [exFromAmount, setExFromAmount] = useState("");
  const [exToAmount, setExToAmount] = useState("");
  const [exDate, setExDate] = useState(() => getTodayDateIso());
  const [exError, setExError] = useState<string | null>(null);

  const activeAccounts = useMemo(
    () => accounts.filter((a) => !a.archived),
    [accounts],
  );
  const archivedAccounts = useMemo(
    () => accounts.filter((a) => Boolean(a.archived)),
    [accounts],
  );

  // Per-currency total balances (never summed across currencies)
  const currencyTotals = useMemo(() => {
    const map = new Map<CurrencyCode, number>();
    for (const acc of activeAccounts) {
      const bal = computeAccountBalanceMinor(
        acc,
        transactions,
        transfers,
        currencyExchanges,
      );
      map.set(acc.currency, (map.get(acc.currency) ?? 0) + bal);
    }
    return SUPPORTED_CURRENCIES.filter((c) => map.has(c)).map((currency) => ({
      currency,
      totalMinor: map.get(currency) ?? 0,
      count: activeAccounts.filter((a) => a.currency === currency).length,
    }));
  }, [activeAccounts, transactions, transfers, currencyExchanges]);

  const visibleAccounts = useMemo(() => {
    const base = showArchived ? accounts : activeAccounts;
    if (selectedCurrencyFilter === "ALL") return base;
    return base.filter((a) => a.currency === selectedCurrencyFilter);
  }, [accounts, activeAccounts, showArchived, selectedCurrencyFilter]);

  const openTransferDialog = () => {
    const first = activeAccounts[0];
    const sameCurr = activeAccounts.find(
      (a) => a.id !== first?.id && a.currency === first?.currency,
    );
    setTrFromId(first?.id ?? "");
    setTrToId(sameCurr?.id ?? "");
    setTrAmount("");
    setTrDesc("");
    setTrDate(getTodayDateIso());
    setTrError(null);
    setShowTransferModal(true);
  };

  const openExchangeDialog = () => {
    const first = activeAccounts[0];
    const diffCurr = activeAccounts.find(
      (a) => a.id !== first?.id && a.currency !== first?.currency,
    );
    setExFromId(first?.id ?? "");
    setExToId(diffCurr?.id ?? "");
    setExFromAmount("");
    setExToAmount("");
    setExDate(getTodayDateIso());
    setExError(null);
    setShowExchangeModal(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = accName.trim();
    if (!trimmed) {
      setAccError("Enter an account name.");
      return;
    }
    const startMinor =
      accStarting.trim().length === 0
        ? 0
        : parseAmountToMinorUnits(accStarting, accCurrency);
    if (startMinor === null || startMinor < 0) {
      setAccError(`Enter a valid non-negative ${accCurrency} starting balance.`);
      return;
    }
    onCreateAccount({
      name: trimmed,
      currency: accCurrency,
      accountType: accType,
      startingBalanceMinorUnits: startMinor,
    });
    setAccName("");
    setAccStarting("");
    setAccError(null);
    setShowCreateModal(false);
  };

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const src = accounts.find((a) => a.id === trFromId);
    const dst = accounts.find((a) => a.id === trToId);
    if (!src || !dst) {
      setTrError("Select both source and destination accounts.");
      return;
    }
    if (src.id === dst.id) {
      setTrError("Source and destination accounts must differ.");
      return;
    }
    if (src.currency !== dst.currency) {
      setTrError("Transfers require accounts with the same currency. Use Exchange for cross-currency.");
      return;
    }
    const amt = parsePositiveAmountToMinorUnits(trAmount, src.currency);
    if (!amt) {
      setTrError(`Enter a valid positive amount in ${src.currency}.`);
      return;
    }
    onRecordTransfer({
      sourceAccountId: src.id,
      destinationAccountId: dst.id,
      amountMinorUnits: amt,
      description: trDesc.trim() || undefined,
      dateIso: trDate,
    });
    setShowTransferModal(false);
  };

  const handleExchangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const src = accounts.find((a) => a.id === exFromId);
    const dst = accounts.find((a) => a.id === exToId);
    if (!src || !dst) {
      setExError("Select both source and destination accounts.");
      return;
    }
    if (src.currency === dst.currency) {
      setExError("Choose two accounts in different currencies.");
      return;
    }
    const srcAmt = parsePositiveAmountToMinorUnits(exFromAmount, src.currency);
    const dstAmt = parsePositiveAmountToMinorUnits(exToAmount, dst.currency);
    if (!srcAmt || !dstAmt) {
      setExError("Enter valid positive amounts for both currencies.");
      return;
    }
    onRecordExchange({
      sourceAccountId: src.id,
      destinationAccountId: dst.id,
      sourceAmountMinorUnits: srcAmt,
      destinationAmountMinorUnits: dstAmt,
      dateIso: exDate,
    });
    setShowExchangeModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col tablet:flex-row tablet:items-center justify-between gap-3">
        <div>
          <h1 className="type-page-title text-[var(--text-primary)]">
            Accounts
          </h1>
          <p className="type-body text-[var(--text-muted)] mt-1">
            Each currency is tracked independently in its own accounts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeAccounts.length >= 2 && (
            <>
              <button
                type="button"
                onClick={openTransferDialog}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Transfer</span>
              </button>
              <button
                type="button"
                onClick={openExchangeDialog}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Exchange</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Account</span>
          </button>
        </div>
      </div>

      {/* Per-currency held balances (strictly uncombined across currencies) */}
      <div className="grid grid-cols-1 tablet:grid-cols-3 gap-4">
        {currencyTotals.map((ct) => (
          <section key={ct.currency} className="artho-card rounded-xl p-5">
            <div className="flex items-baseline justify-between gap-2">
              <p className="type-label text-[var(--text-muted)]">
                Total {ct.currency} Balance
              </p>
              <span className="type-meta text-[var(--text-muted)]">
                {ct.count} {ct.count === 1 ? "account" : "accounts"}
              </span>
            </div>
            <p className="mt-2 type-kpi-value text-[var(--text-primary)] font-mono-tabular">
              {formatMultiCurrencyMinor(ct.totalMinor, ct.currency)}
            </p>
          </section>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter accounts by currency"
          className="inline-flex items-center gap-1 p-1 rounded-lg border"
          style={{
            backgroundColor: "var(--surface-subtle)",
            borderColor: "var(--border-subtle)",
          }}
        >
          {(["ALL", ...SUPPORTED_CURRENCIES] as const).map((code) => {
            const active = selectedCurrencyFilter === code;
            return (
              <button
                key={code}
                type="button"
                onClick={() => setSelectedCurrencyFilter(code)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? "bg-[var(--surface-card)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {code === "ALL"
                  ? "All Currencies"
                  : `${getCurrencySymbol(code)} ${code}`}
              </button>
            );
          })}
        </div>

        {archivedAccounts.length > 0 && (
          <button
            type="button"
            onClick={() => setShowArchived((v) => !v)}
            className="text-xs font-semibold text-[var(--accent-fg)] hover:underline cursor-pointer"
          >
            {showArchived
              ? "Hide archived accounts"
              : `Show archived (${archivedAccounts.length})`}
          </button>
        )}
      </div>

      {/* Accounts List */}
      <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4">
        {visibleAccounts.map((acc) => {
          const balMinor = computeAccountBalanceMinor(
            acc,
            transactions,
            transfers,
            currencyExchanges,
          );
          const isPrimary = acc.id === activeAccountId;
          const canArchive = activeAccounts.length > 1 || acc.archived;

          return (
            <article
              key={acc.id}
              className={`artho-card rounded-xl p-5 space-y-4 ${
                acc.archived ? "opacity-75" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)] shrink-0">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="type-feature-title text-[var(--text-primary)] truncate">
                      {acc.name}
                    </h2>
                    <p className="type-meta text-[var(--text-muted)] mt-0.5">
                      {acc.currency}
                      {acc.accountType ? ` · ${acc.accountType}` : ""}
                      {acc.archived ? " · Archived" : ""}
                      {isPrimary && !acc.archived ? " · Primary" : ""}
                    </p>
                  </div>
                </div>

                {canArchive && (
                  <button
                    type="button"
                    onClick={() => onToggleArchiveAccount(acc.id)}
                    aria-label={
                      acc.archived
                        ? `Restore ${acc.name}`
                        : `Archive ${acc.name}`
                    }
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer shrink-0"
                  >
                    {acc.archived ? (
                      <ArchiveRestore className="w-4 h-4" />
                    ) : (
                      <Archive className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>

              <div className="flex items-end justify-between gap-3 pt-2 border-t border-[var(--divider-subtle)]">
                <div>
                  <p className="type-meta text-[var(--text-muted)]">
                    Current balance
                  </p>
                  <p className="type-kpi-value text-[var(--text-primary)] font-mono-tabular mt-0.5">
                    {formatMultiCurrencyMinor(balMinor, acc.currency)}
                  </p>
                </div>

                {!acc.archived && !isPrimary && (
                  <button
                    type="button"
                    onClick={() => onSelectActiveAccount(acc.id)}
                    className="text-xs font-semibold text-[var(--accent-fg)] hover:underline cursor-pointer"
                  >
                    Set as default
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Transfers & Exchanges Log */}
      {(transfers.length > 0 || currencyExchanges.length > 0) && (
        <section className="artho-card rounded-xl p-5 space-y-3">
          <h2 className="type-section-heading text-[var(--text-primary)]">
            Transfers & Exchanges
          </h2>
          <p className="type-meta text-[var(--text-muted)]">
            Internal movements between your accounts do not count as income or
            expenses.
          </p>
          <div className="divide-y divide-[var(--divider-subtle)]">
            {transfers.map((tr) => {
              const src = accounts.find((a) => a.id === tr.sourceAccountId);
              const dst = accounts.find((a) => a.id === tr.destinationAccountId);
              return (
                <div
                  key={tr.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="type-tx-title text-[var(--text-primary)]">
                      {src?.name ?? "Source"} → {dst?.name ?? "Destination"}
                    </p>
                    <p className="type-meta text-[var(--text-muted)]">
                      Transfer · {formatDisplayDate(tr.dateIso)}
                      {tr.description ? ` · ${tr.description}` : ""}
                    </p>
                  </div>
                  <span className="type-tx-amount font-mono-tabular text-[var(--text-primary)]">
                    {formatMultiCurrencyMinor(tr.amountMinorUnits, tr.currency)}
                  </span>
                </div>
              );
            })}
            {currencyExchanges.map((ex) => {
              const src = accounts.find((a) => a.id === ex.sourceAccountId);
              const dst = accounts.find((a) => a.id === ex.destinationAccountId);
              return (
                <div
                  key={ex.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="type-tx-title text-[var(--text-primary)]">
                      {src?.name ?? ex.sourceCurrency} →{" "}
                      {dst?.name ?? ex.destinationCurrency}
                    </p>
                    <p className="type-meta text-[var(--text-muted)]">
                      Currency Exchange · {formatDisplayDate(ex.dateIso)}
                    </p>
                  </div>
                  <span className="type-tx-amount font-mono-tabular text-[var(--text-primary)]">
                    {formatMultiCurrencyMinor(
                      ex.sourceAmountMinorUnits,
                      ex.sourceCurrency,
                    )}{" "}
                    →{" "}
                    {formatMultiCurrencyMinor(
                      ex.destinationAmountMinorUnits,
                      ex.destinationCurrency,
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Create Account Modal */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add account"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
        >
          <form
            onSubmit={handleCreateSubmit}
            className="artho-card rounded-xl p-5 max-w-md w-full space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="type-feature-title text-[var(--text-primary)]">
                Add Account
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block type-label text-[var(--text-primary)] mb-1">
                  Account Name
                </label>
                <input
                  type="text"
                  value={accName}
                  onChange={(e) => {
                    setAccName(e.target.value);
                    setAccError(null);
                  }}
                  placeholder="e.g. USD Freelance Wallet"
                  className="w-full px-3 py-2 rounded-lg text-sm border text-[var(--text-primary)]"
                  style={{
                    backgroundColor: "var(--input-bg)",
                    borderColor: "var(--input-border)",
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block type-label text-[var(--text-primary)] mb-1">
                    Currency
                  </label>
                  <select
                    value={accCurrency}
                    onChange={(e) =>
                      setAccCurrency(e.target.value as CurrencyCode)
                    }
                    className="w-full px-3 py-2 rounded-lg text-sm border text-[var(--text-primary)]"
                    style={{
                      backgroundColor: "var(--input-bg)",
                      borderColor: "var(--input-border)",
                    }}
                  >
                    {SUPPORTED_CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c} ({getCurrencySymbol(c)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block type-label text-[var(--text-primary)] mb-1">
                    Type
                  </label>
                  <select
                    value={accType}
                    onChange={(e) => setAccType(e.target.value as AccountType)}
                    className="w-full px-3 py-2 rounded-lg text-sm border text-[var(--text-primary)]"
                    style={{
                      backgroundColor: "var(--input-bg)",
                      borderColor: "var(--input-border)",
                    }}
                  >
                    {ACCOUNT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block type-label text-[var(--text-primary)] mb-1">
                  Opening Balance ({accCurrency})
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={accStarting}
                  onChange={(e) => {
                    setAccStarting(e.target.value);
                    setAccError(null);
                  }}
                  placeholder="0.00"
                  className="w-full px-3 py-2 rounded-lg text-sm font-mono-tabular border text-[var(--text-primary)]"
                  style={{
                    backgroundColor: "var(--input-bg)",
                    borderColor: "var(--input-border)",
                  }}
                />
              </div>

              {accError && (
                <p role="alert" className="type-meta text-[var(--expense-fg)]">
                  {accError}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-[var(--text-muted)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] cursor-pointer"
              >
                Create Account
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Transfer Modal */}
      {showTransferModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Internal transfer"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
        >
          <form
            onSubmit={handleTransferSubmit}
            className="artho-card rounded-xl p-5 max-w-md w-full space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="type-feature-title text-[var(--text-primary)]">
                Transfer Between Accounts
              </h2>
              <button
                type="button"
                onClick={() => setShowTransferModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block type-label mb-1">From</label>
                <select
                  value={trFromId}
                  onChange={(e) => setTrFromId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border text-[var(--text-primary)]"
                  style={{
                    backgroundColor: "var(--input-bg)",
                    borderColor: "var(--input-border)",
                  }}
                >
                  {activeAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.currency})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block type-label mb-1">To</label>
                <select
                  value={trToId}
                  onChange={(e) => setTrToId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border text-[var(--text-primary)]"
                  style={{
                    backgroundColor: "var(--input-bg)",
                    borderColor: "var(--input-border)",
                  }}
                >
                  <option value="">Select destination</option>
                  {activeAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.currency})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block type-label mb-1">Amount</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={trAmount}
                    onChange={(e) => setTrAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 rounded-lg text-sm font-mono-tabular border text-[var(--text-primary)]"
                    style={{
                      backgroundColor: "var(--input-bg)",
                      borderColor: "var(--input-border)",
                    }}
                  />
                </div>
                <div>
                  <label className="block type-label mb-1">Date</label>
                  <input
                    type="date"
                    value={trDate}
                    onChange={(e) => setTrDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border text-[var(--text-primary)]"
                    style={{
                      backgroundColor: "var(--input-bg)",
                      borderColor: "var(--input-border)",
                    }}
                  />
                </div>
              </div>
              {trError && (
                <p role="alert" className="type-meta text-[var(--expense-fg)]">
                  {trError}
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowTransferModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-[var(--text-muted)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] cursor-pointer"
              >
                Record Transfer
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Currency Exchange Modal */}
      {showExchangeModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Currency exchange"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
        >
          <form
            onSubmit={handleExchangeSubmit}
            className="artho-card rounded-xl p-5 max-w-md w-full space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="type-feature-title text-[var(--text-primary)]">
                Record Currency Exchange
              </h2>
              <button
                type="button"
                onClick={() => setShowExchangeModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block type-label mb-1">From Account</label>
                <select
                  value={exFromId}
                  onChange={(e) => setExFromId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border text-[var(--text-primary)]"
                  style={{
                    backgroundColor: "var(--input-bg)",
                    borderColor: "var(--input-border)",
                  }}
                >
                  {activeAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.currency})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block type-label mb-1">To Account</label>
                <select
                  value={exToId}
                  onChange={(e) => setExToId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border text-[var(--text-primary)]"
                  style={{
                    backgroundColor: "var(--input-bg)",
                    borderColor: "var(--input-border)",
                  }}
                >
                  <option value="">Select destination</option>
                  {activeAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.currency})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block type-label mb-1">Sent Amount</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={exFromAmount}
                    onChange={(e) => setExFromAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 rounded-lg text-sm font-mono-tabular border text-[var(--text-primary)]"
                    style={{
                      backgroundColor: "var(--input-bg)",
                      borderColor: "var(--input-border)",
                    }}
                  />
                </div>
                <div>
                  <label className="block type-label mb-1">Received Amount</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={exToAmount}
                    onChange={(e) => setExToAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 rounded-lg text-sm font-mono-tabular border text-[var(--text-primary)]"
                    style={{
                      backgroundColor: "var(--input-bg)",
                      borderColor: "var(--input-border)",
                    }}
                  />
                </div>
              </div>
              <div>
                <label className="block type-label mb-1">Date</label>
                <input
                  type="date"
                  value={exDate}
                  onChange={(e) => setExDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border text-[var(--text-primary)]"
                  style={{
                    backgroundColor: "var(--input-bg)",
                    borderColor: "var(--input-border)",
                  }}
                />
              </div>
              {exError && (
                <p role="alert" className="type-meta text-[var(--expense-fg)]">
                  {exError}
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowExchangeModal(false)}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-[var(--text-muted)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] cursor-pointer"
              >
                Record Exchange
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
