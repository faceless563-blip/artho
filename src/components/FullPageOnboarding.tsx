import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { User } from "firebase/auth";
import { ARTHO_LOGO_PRIMARY } from "../constants/assets";
import { validateProfileName, validateStartingBalance } from "../utils/finance";
import { ArthoCoinMascot } from "./ArthoCoinMascot";
import { GoogleSignInButton } from "./GoogleSignInButton";

interface FullPageOnboardingProps {
  onComplete: (profileName: string, startingBalancePoisha: number) => void;
  onSkip: () => void;
  logoUrl?: string;
  authUser?: User | null;
  signingIn?: boolean;
  authError?: string | null;
  onSignInWithGoogle?: () => void;
}

export const FullPageOnboarding: React.FC<FullPageOnboardingProps> = ({
  onComplete,
  onSkip,
  logoUrl,
  authUser,
  signingIn = false,
  authError,
  onSignInWithGoogle,
}) => {
  const reducedMotion = useReducedMotion();
  const [name, setName] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [startingBalance, setStartingBalance] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!nameTouched && !name && authUser?.displayName) {
      setName(authUser.displayName.slice(0, 40));
    }
  }, [authUser?.displayName, name, nameTouched]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nameErr = validateProfileName(name);
    if (nameErr) {
      setError(nameErr);
      return;
    }
    const balRes = validateStartingBalance(startingBalance);
    if (!balRes.valid || balRes.poisha === undefined) {
      setError(balRes.error ?? "Enter a valid starting value in BDT.");
      return;
    }
    setError(null);
    onComplete(name.trim(), balRes.poisha);
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--bg-page)] text-[var(--text-primary)] flex items-center justify-center px-4 py-6 tablet:px-6 tablet:py-10 overflow-x-clip">
      <motion.main
        aria-labelledby="onboarding-title"
        initial={reducedMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-5xl grid grid-cols-1 desktop:grid-cols-12 gap-5 desktop:gap-6 items-stretch"
      >
        {/* Left Visual Stage with Animated Friendly Emerald Coin Mascot */}
        <section
          aria-label="Welcome to Artho"
          className="desktop:col-span-5 relative rounded-3xl overflow-hidden bg-[#0e1522] text-white p-5 tablet:p-6 desktop:p-8 flex flex-col justify-between shadow-xl border border-white/10"
        >
          {/* Ambient emerald radial backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 50% 34%, rgba(16, 185, 129, 0.28) 0%, rgba(6, 78, 59, 0.16) 44%, rgba(14, 21, 34, 0.96) 82%)",
            }}
          />

          {/* Brand Header Lockup */}
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-9 h-9 desktop:w-10 desktop:h-10 rounded-xl overflow-hidden bg-white p-0.5 shadow-sm shrink-0 flex items-center justify-center">
              <img
                src={logoUrl || ARTHO_LOGO_PRIMARY}
                alt="Artho logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <div className="min-w-0">
              <span className="font-display text-base font-bold tracking-tight text-white block leading-tight">
                Artho
              </span>
              <span className="text-xs text-emerald-200/80 block">
                Personal Finance
              </span>
            </div>
          </div>

          {/* Center Animated Mascot + Speech Bubble */}
          <div className="relative z-10 my-4 desktop:my-8 flex flex-col items-center text-center">
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 8, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.25, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="relative mb-3.5 px-4 py-2 rounded-2xl bg-[#16322f] border border-emerald-400/25 shadow-md max-w-[260px]"
            >
              <p className="text-xs font-medium text-emerald-50 leading-snug">
                {authUser
                  ? "Awesome! Your Google backup is connected."
                  : "Hi! Sign in with Google or set your starting balance below."}
              </p>
              <span
                aria-hidden="true"
                className="absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-3 h-3 rotate-45 bg-[#16322f] border-r border-b border-emerald-400/25"
              />
            </motion.div>

            <ArthoCoinMascot
              mood={authUser ? "connected" : "wave"}
              size="lg"
            />
          </div>

          {/* Editorial Headline & Quiet Unboxed Metadata */}
          <div className="relative z-10 space-y-1.5 desktop:space-y-2.5 text-center desktop:text-left">
            <h1
              id="onboarding-title"
              className="font-display text-xl tablet:text-2xl desktop:text-3xl font-bold tracking-tight text-white leading-tight [text-wrap:balance]"
            >
              Track your Taka with clarity and calm.
            </h1>
            <p className="text-xs text-emerald-100/75 leading-relaxed">
              BDT first <span aria-hidden="true">·</span> Multi-currency accounts{" "}
              <span aria-hidden="true">·</span> Instant sync across devices
            </p>
          </div>
        </section>

        {/* Right Interactive Setup Form */}
        <section
          aria-label="Account setup"
          className="desktop:col-span-7 rounded-3xl bg-[var(--surface-card)] border border-[var(--border-subtle)] p-6 tablet:p-8 desktop:p-10 flex flex-col justify-between shadow-sm"
        >
          <motion.form
            onSubmit={handleSubmit}
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6 my-auto"
          >
            <div>
              <h2 className="font-display text-xl tablet:text-2xl font-bold tracking-tight text-[var(--text-primary)] [text-wrap:balance]">
                Welcome to Artho
              </h2>
              <p className="type-body text-[var(--text-muted)] mt-1.5">
                Connect Google to sync safely across devices, or customize your
                name and optional starting value to get started right away.
              </p>
            </div>

            {/* Google Sign-In Block (Social First) */}
            {onSignInWithGoogle && (
              <div className="space-y-2">
                {authUser ? (
                  <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[var(--income-soft)] border border-[var(--income-border)]">
                    <div className="flex items-center gap-3 min-w-0">
                      {authUser.photoURL ? (
                        <img
                          src={authUser.photoURL}
                          alt={authUser.displayName || "Google profile"}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded-full object-cover border border-[var(--income-border)] shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-[var(--income-fg)]/15 text-[var(--income-fg)] flex items-center justify-center shrink-0">
                          <CheckCircle2 className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          Signed in as {authUser.displayName || "Google User"}
                        </p>
                        {authUser.email && (
                          <p className="text-[11px] text-[var(--text-muted)] truncate">
                            {authUser.email}
                          </p>
                        )}
                      </div>
                    </div>
                    <CheckCircle2
                      className="w-5 h-5 text-[var(--income-fg)] shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                ) : (
                  <>
                    <GoogleSignInButton
                      onClick={onSignInWithGoogle}
                      signingIn={signingIn}
                      variant="surface"
                      className="w-full"
                    />
                    <p className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                      <ShieldCheck
                        className="w-3.5 h-3.5 text-[var(--income-fg)] shrink-0"
                        aria-hidden="true"
                      />
                      <span>
                        Please sign in with Google to back up your accounts,
                        transactions, and goals.
                      </span>
                    </p>
                  </>
                )}

                {authError && (
                  <p role="alert" className="type-meta font-medium text-[var(--expense-fg)]">
                    {authError}
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center gap-3" aria-hidden="true">
              <div className="h-px flex-1 bg-[var(--divider-subtle)]" />
              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                Your profile & starting value
              </span>
              <div className="h-px flex-1 bg-[var(--divider-subtle)]" />
            </div>

            {/* Optional Display Name */}
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="setup-profile-name"
                  className="block type-label font-semibold text-[var(--text-primary)] mb-1.5"
                >
                  Your Name{" "}
                  <span className="font-normal text-[var(--text-muted)]">
                    (optional)
                  </span>
                </label>
                <input
                  id="setup-profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setNameTouched(true);
                    setName(e.target.value);
                    setError(null);
                  }}
                  maxLength={45}
                  placeholder="e.g. Nadia"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm border text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  style={{
                    backgroundColor: "var(--input-bg)",
                    borderColor: "var(--input-border)",
                  }}
                />
              </div>

              {/* Optional Starting Value in BDT */}
              <div>
                <label
                  htmlFor="setup-starting-balance"
                  className="block type-label font-semibold text-[var(--text-primary)] mb-1.5"
                >
                  Starting Value in BDT{" "}
                  <span className="font-normal text-[var(--text-muted)]">
                    (optional)
                  </span>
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
                    className="w-full min-h-[44px] pl-8 pr-4 py-2.5 rounded-xl text-sm font-mono-tabular border text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                    style={{
                      backgroundColor: "var(--input-bg)",
                      borderColor: "var(--input-border)",
                    }}
                  />
                </div>
                <p className="type-meta text-[var(--text-muted)] mt-1.5">
                  Counted in Available Balance, excluded from Income.
                </p>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="text-xs font-medium text-[var(--expense-fg)]"
              >
                {error}
              </p>
            )}

            {/* Action Row */}
            <div className="flex flex-col-reverse tablet:flex-row tablet:items-center tablet:justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={onSkip}
                className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer whitespace-nowrap"
              >
                Skip for now
              </button>
              <button
                type="submit"
                className="min-h-[46px] px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-sm cursor-pointer whitespace-nowrap"
              >
                <span>Start Using Artho</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </motion.form>
        </section>
      </motion.main>
    </div>
  );
};
