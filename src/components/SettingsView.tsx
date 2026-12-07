import React, { useEffect, useState } from "react";
import { Check, Download, Moon, Sun, Wallet } from "lucide-react";
import {
  validateProfileName,
  validateStartingBalance,
} from "../utils/finance";
import { formatPoisha, formatPoishaPlainInput } from "../utils/money";

interface SettingsViewProps {
  profileName: string;
  onSaveProfileName: (name: string) => void;
  darkModeEnabled: boolean;
  onToggleDarkMode: () => void;
  startingBalancePoisha: number;
  onSaveStartingBalance: (poisha: number) => void;
  transactionCount: number;
  onExportCsv: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profileName,
  onSaveProfileName,
  darkModeEnabled,
  onToggleDarkMode,
  startingBalancePoisha,
  onSaveStartingBalance,
  transactionCount,
  onExportCsv,
}) => {
  const [nameInput, setNameInput] = useState(profileName);
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSaved, setNameSaved] = useState(false);

  const [balanceInput, setBalanceInput] = useState(
    formatPoishaPlainInput(startingBalancePoisha),
  );
  const [balanceError, setBalanceError] = useState<string | null>(null);
  const [balanceSaved, setBalanceSaved] = useState(false);

  useEffect(() => {
    setNameInput(profileName);
  }, [profileName]);

  useEffect(() => {
    setBalanceInput(formatPoishaPlainInput(startingBalancePoisha));
  }, [startingBalancePoisha]);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateProfileName(nameInput);
    if (err) {
      setNameError(err);
      return;
    }
    setNameError(null);
    onSaveProfileName(nameInput.trim());
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 2000);
  };

  const handleSaveBalance = (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateStartingBalance(balanceInput);
    if (!res.valid || res.poisha === undefined) {
      setBalanceError(res.error ?? "Invalid starting balance.");
      return;
    }
    setBalanceError(null);
    onSaveStartingBalance(res.poisha);
    setBalanceInput(formatPoishaPlainInput(res.poisha));
    setBalanceSaved(true);
    setTimeout(() => setBalanceSaved(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="type-page-title text-[var(--text-primary)]">Settings</h1>
        <p className="type-body text-[var(--text-muted)] mt-1">
          Profile, theme, opening balance, and CSV export
        </p>
      </div>

      {/* Greeting Name */}
      <form
        onSubmit={handleSaveName}
        className="artho-card rounded-xl p-5 space-y-3"
      >
        <div>
          <h2 className="type-feature-title text-[var(--text-primary)]">
            Display Name
          </h2>
          <p className="type-body text-[var(--text-muted)] mt-0.5">
            Used in the dashboard greeting (optional, max 40 characters).
          </p>
        </div>

        <div className="flex flex-col tablet:flex-row gap-3">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              setNameError(null);
            }}
            maxLength={45}
            placeholder="e.g. Aria"
            aria-label="Display name"
            className="flex-1 px-3.5 py-2.5 rounded-lg text-sm border text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            style={{
              backgroundColor: "var(--input-bg)",
              borderColor: "var(--input-border)",
            }}
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-lg text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-colors duration-150 cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-1.5"
          >
            {nameSaved ? (
              <>
                <Check className="w-4 h-4" />
                <span>Saved</span>
              </>
            ) : (
              <span>Save Name</span>
            )}
          </button>
        </div>

        {nameError && (
          <p
            role="alert"
            className="type-meta font-medium text-[var(--expense-fg)]"
          >
            {nameError}
          </p>
        )}
      </form>

      {/* Dark Mode Toggle */}
      <section className="artho-card rounded-xl p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-[var(--accent-soft)] text-[var(--accent-fg)] shrink-0">
            {darkModeEnabled ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4" />
            )}
          </div>
          <div>
            <h2 className="type-feature-title text-[var(--text-primary)]">
              Appearance
            </h2>
            <p className="type-body text-[var(--text-muted)]">
              {darkModeEnabled ? "Dark theme active" : "Light theme active"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleDarkMode}
          role="switch"
          aria-checked={darkModeEnabled}
          aria-label="Dark Mode"
          className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center cursor-pointer shrink-0 ${
            darkModeEnabled
              ? "bg-[var(--accent)] justify-end"
              : "bg-slate-300 dark:bg-slate-700 justify-start"
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
        </button>
      </section>

      {/* Opening Starting Balance */}
      <form
        onSubmit={handleSaveBalance}
        className="artho-card rounded-xl p-5 space-y-3"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="type-feature-title text-[var(--text-primary)]">
              Opening Starting Balance
            </h2>
            <p className="type-body text-[var(--text-muted)] mt-0.5">
              Included in Available Balance, excluded from Total Income.
              Current:{" "}
              <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                {formatPoisha(startingBalancePoisha)}
              </span>
              .
            </p>
          </div>
          <Wallet
            className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-1"
            aria-hidden="true"
          />
        </div>

        <div className="flex flex-col tablet:flex-row gap-3">
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono-tabular font-semibold text-[var(--text-muted)]">
              ৳
            </span>
            <input
              type="text"
              inputMode="decimal"
              value={balanceInput}
              onChange={(e) => {
                setBalanceInput(e.target.value);
                setBalanceError(null);
              }}
              placeholder="0.00"
              aria-label="Opening starting balance in BDT"
              className="w-full pl-8 pr-4 py-2.5 rounded-lg text-sm font-mono-tabular border text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              style={{
                backgroundColor: "var(--input-bg)",
                borderColor: "var(--input-border)",
              }}
            />
          </div>

          <button
            type="submit"
            className="px-4 py-2.5 rounded-lg text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-colors duration-150 cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-1.5"
          >
            {balanceSaved ? (
              <>
                <Check className="w-4 h-4" />
                <span>Updated</span>
              </>
            ) : (
              <span>Save Balance</span>
            )}
          </button>
        </div>

        {balanceError && (
          <p
            role="alert"
            className="type-meta font-medium text-[var(--expense-fg)]"
          >
            {balanceError}
          </p>
        )}
      </form>

      {/* Currency Info + CSV Export */}
      <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4">
        <section className="artho-card rounded-xl p-5 space-y-2">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="type-feature-title text-[var(--text-primary)]">
              Currency
            </h2>
            <span className="type-label font-mono-tabular font-semibold text-[var(--accent-fg)]">
              BDT (৳)
            </span>
          </div>
          <p className="type-body text-[var(--text-muted)]">
            Bangladeshi Taka with integer poisha precision (1 BDT = 100 poisha).
          </p>
        </section>

        <section className="artho-card rounded-xl p-5 flex flex-col justify-between gap-3">
          <div>
            <h2 className="type-feature-title text-[var(--text-primary)]">
              Export Local Ledger
            </h2>
            <p className="type-body text-[var(--text-muted)] mt-0.5">
              RFC 4180 CSV with opening balance and{" "}
              <span className="font-mono-tabular font-medium text-[var(--text-primary)]">
                {transactionCount}
              </span>{" "}
              {transactionCount === 1 ? "transaction" : "transactions"}.
            </p>
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            className="self-start inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-[var(--input-border)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </section>
      </div>
    </div>
  );
};
