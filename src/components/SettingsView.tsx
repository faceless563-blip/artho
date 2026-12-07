import React, { useEffect, useState } from "react";
import { Check, Download, Image as ImageIcon, Moon, Sun, Wallet } from "lucide-react";
import {
  ARTHO_LOGO_BANKNOTE,
  ARTHO_LOGO_EMERALD,
  ARTHO_LOGO_PRIMARY,
  ARTHO_LOGO_RIBBON,
} from "../constants/assets";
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
  activeLogoUrl?: string;
  onSelectLogo: (url: string) => void;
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
  activeLogoUrl,
  onSelectLogo,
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

      {/* Brand Logo & App Icon */}
      <section className="artho-card rounded-xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="type-feature-title text-[var(--text-primary)]">
                Brand Logo & App Icon
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                Custom Edition
              </span>
            </div>
            <p className="type-body text-[var(--text-muted)] mt-1">
              Select your preferred logo style featuring the architectural letter 'A' and Bangladeshi cash banknote.
            </p>
          </div>
          <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-[var(--surface-subtle)] text-[var(--text-muted)] shrink-0">
            <ImageIcon className="w-4 h-4" />
          </div>
        </div>

        <div className="grid grid-cols-1 tablet:grid-cols-3 gap-3">
          {[
            {
              id: "banknote",
              name: "BDT Note Wrap",
              badge: "Authentic Cash",
              desc: "Authentic ৳100 note on crisp white",
              url: ARTHO_LOGO_BANKNOTE,
            },
            {
              id: "emerald",
              name: "Forest App Badge",
              badge: "Squircle Icon",
              desc: "Rich pine green badge with note ribbon",
              url: ARTHO_LOGO_EMERALD,
            },
            {
              id: "ribbon",
              name: "Minimalist Ribbon",
              badge: "Modern Clean",
              desc: "Origami fold with money ribbon on white",
              url: ARTHO_LOGO_RIBBON,
            },
          ].map((opt) => {
            const isSelected =
              (activeLogoUrl || ARTHO_LOGO_PRIMARY) === opt.url;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectLogo(opt.url)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 relative ${
                  isSelected
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-2 ring-[var(--accent)]/20 shadow-sm"
                    : "border-[var(--border-subtle)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {opt.badge}
                  </span>
                  {isSelected && (
                    <span className="w-4 h-4 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>

                <div className="w-full aspect-square rounded-lg overflow-hidden bg-white p-1 border border-slate-200/80 shadow-xs flex items-center justify-center">
                  <img
                    src={opt.url}
                    alt={opt.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain rounded-md"
                  />
                </div>

                <div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    {opt.name}
                  </p>
                  <p className="type-meta text-[var(--text-muted)] mt-0.5 line-clamp-2">
                    {opt.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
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
