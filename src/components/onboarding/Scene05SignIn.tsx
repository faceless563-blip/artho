import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Lock } from "lucide-react";
import { User } from "firebase/auth";
import { ARTHO_LOGO_PRIMARY } from "../../constants/assets";
import {
  validateProfileName,
  validateStartingBalance,
} from "../../utils/finance";
import { GoogleSignInButton } from "../GoogleSignInButton";

interface Scene05SignInProps {
  reducedMotion: boolean;
  logoUrl?: string;
  initialProfileName?: string;
  hasExistingSetup?: boolean;
  authUser?: User | null;
  signingIn?: boolean;
  authError?: string | null;
  onSignInWithGoogle?: () => void;
  onComplete: (
    profileName: string,
    startingBalancePoisha: number,
    startingBalanceProvided?: boolean,
  ) => void;
  onSkip: () => void;
  onAudioCue?: (cue: "complete") => void;
}

export const Scene05SignIn: React.FC<Scene05SignInProps> = ({
  reducedMotion,
  logoUrl,
  initialProfileName = "",
  hasExistingSetup = false,
  authUser,
  signingIn = false,
  authError,
  onSignInWithGoogle,
  onComplete,
  onSkip,
  onAudioCue,
}) => {
  const [name, setName] = useState(initialProfileName);
  const [nameTouched, setNameTouched] = useState(false);
  const [startingBalance, setStartingBalance] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!nameTouched && !name && (initialProfileName || authUser?.displayName)) {
      setName((initialProfileName || authUser?.displayName || "").slice(0, 40));
    }
  }, [authUser?.displayName, initialProfileName, name, nameTouched]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nameErr = validateProfileName(name);
    if (nameErr) {
      setError(nameErr);
      return;
    }
    const trimmedBal = startingBalance.trim();
    const balRes = validateStartingBalance(startingBalance);
    if (!balRes.valid || balRes.poisha === undefined) {
      setError(balRes.error ?? "Enter a valid starting value in BDT.");
      return;
    }
    setError(null);
    onAudioCue?.("complete");
    onComplete(name.trim(), balRes.poisha, trimmedBal.length > 0);
  };

  return (
    <div
      data-testid="onboarding-scene-signin"
      className="w-full max-w-2xl mx-auto px-4 tablet:px-6 py-4 tablet:py-6"
    >
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden rounded-3xl bg-[#FCFBF7]/70 backdrop-blur-2xl backdrop-saturate-150 border border-white/85 p-6 tablet:p-10 shadow-[0_28px_72px_-18px_rgba(11,93,70,0.16),inset_0_1px_0_rgba(255,255,255,0.96)] space-y-6"
      >
        {/* Subtle emerald specular glow across upper frosted ridge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-40 rounded-full opacity-45"
          style={{
            background:
              "radial-gradient(circle, rgba(16, 185, 129, 0.22) 0%, transparent 70%)",
          }}
        />

        {/* Calm Editorial Brand Reveal */}
        <div className="relative z-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl mx-auto overflow-hidden bg-white/90 p-1 border border-white shadow-sm flex items-center justify-center">
            <img
              src={logoUrl || ARTHO_LOGO_PRIMARY}
              alt="Artho logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain rounded-xl"
            />
          </div>
          <h1 className="font-display text-2xl tablet:text-4xl font-bold tracking-tight text-[#111815] leading-[1.1] [text-wrap:balance]">
            Your money. Your direction.
          </h1>
          <p className="text-sm text-[#49534E] max-w-md mx-auto leading-relaxed">
            Connect Google to keep your accounts, transactions, and savings
            goals backed up privately—or enter directly and connect anytime.
          </p>
        </div>

        {/* Genuine Google Sign-In Integration */}
        {onSignInWithGoogle && (
          <div className="relative z-10 space-y-2.5">
            {authUser ? (
              <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-emerald-500/[0.1] border border-emerald-600/25">
                <div className="flex items-center gap-3 min-w-0">
                  {authUser.photoURL ? (
                    <img
                      src={authUser.photoURL}
                      alt={authUser.displayName || "Google profile"}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-full object-cover border border-emerald-600/20 shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-[#0B7D5F]/15 text-[#0B7D5F] flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111815] truncate">
                      Signed in as {authUser.displayName || "Google User"}
                    </p>
                    {authUser.email && (
                      <p className="text-[11px] text-[#49534E] truncate">
                        {authUser.email}
                      </p>
                    )}
                  </div>
                </div>
                <CheckCircle2
                  className="w-5 h-5 text-[#0B7D5F] shrink-0"
                  aria-hidden="true"
                />
              </div>
            ) : (
              <>
                <GoogleSignInButton
                  onClick={onSignInWithGoogle}
                  signingIn={signingIn}
                  variant="surface"
                  label="Continue with Google"
                  className="w-full"
                />
                <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#59645E] text-center">
                  <Lock className="w-3 h-3 text-[#0B5D46] shrink-0" aria-hidden="true" />
                  <span>
                    Only your ARTHO workspace data syncs to your private Firebase
                    account.
                  </span>
                </p>
              </>
            )}

            {authError && (
              <p
                role="alert"
                className="text-xs font-medium text-[#C93244] text-center"
              >
                {authError}
              </p>
            )}
          </div>
        )}

        {/* Optional Setup Inputs + Enter ARTHO Form */}
        <form onSubmit={handleSubmit} className="relative z-10 space-y-4 pt-3 border-t border-[#111815]/[0.08]">
          <div className="grid grid-cols-1 tablet:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="setup-profile-name"
                className="block text-xs font-semibold text-[#111815] mb-1.5"
              >
                Your Name{" "}
                <span className="font-normal text-[#59645E]">(optional)</span>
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
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm bg-white/80 backdrop-blur-sm border border-[#111815]/12 text-[#111815] placeholder:text-[#7D857F] focus:outline-none focus:ring-2 focus:ring-[#0B5D46]"
              />
            </div>

            <div>
              <label
                htmlFor="setup-starting-balance"
                className="block text-xs font-semibold text-[#111815] mb-1.5"
              >
                Starting Balance in BDT{" "}
                <span className="font-normal text-[#59645E]">
                  {hasExistingSetup ? "(keep blank to preserve)" : "(optional)"}
                </span>
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute z-10 left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono-tabular font-semibold text-[#49534E]">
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
                  placeholder={hasExistingSetup ? "Unchanged" : "0.00"}
                  className="w-full min-h-[44px] pl-8 pr-4 py-2.5 rounded-xl text-sm font-mono-tabular bg-white/80 backdrop-blur-sm border border-[#111815]/12 text-[#111815] placeholder:text-[#7D857F] focus:outline-none focus:ring-2 focus:ring-[#0B5D46]"
                />
              </div>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-[#C93244]">
              {error}
            </p>
          )}

          <div className="flex flex-col-reverse tablet:flex-row tablet:items-center tablet:justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={onSkip}
              className="min-h-[44px] px-4 py-2.5 rounded-xl text-xs font-semibold text-[#59645E] hover:text-[#111815] hover:bg-white/60 transition-colors cursor-pointer whitespace-nowrap"
            >
              {hasExistingSetup
                ? "Return to dashboard"
                : "Continue without signing in"}
            </button>
            <button
              type="submit"
              className="min-h-[46px] px-6 py-2.5 rounded-xl text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-[0_12px_24px_-8px_rgba(11,93,70,0.45)] cursor-pointer whitespace-nowrap"
              style={{
                background:
                  "linear-gradient(135deg, #0B5D46 0%, #0E7759 100%)",
              }}
            >
              <span>Enter Artho</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
