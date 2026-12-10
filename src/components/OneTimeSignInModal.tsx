import React, { useEffect } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Cloud, X } from "lucide-react";
import { ArthoCoinMascot } from "./ArthoCoinMascot";
import { GoogleSignInButton } from "./GoogleSignInButton";

interface OneTimeSignInModalProps {
  signingIn?: boolean;
  authError?: string | null;
  onSignInWithGoogle: () => void;
  onDismiss: () => void;
}

export const OneTimeSignInModal: React.FC<OneTimeSignInModalProps> = ({
  signingIn = false,
  authError,
  onSignInWithGoogle,
  onDismiss,
}) => {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onDismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onDismiss]);

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={reducedMotion ? undefined : { opacity: 0 }}
      transition={{ duration: 0.2 }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onDismiss();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-nudge-title"
        initial={reducedMotion ? false : { opacity: 0, scale: 0.9, y: 26 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={reducedMotion ? undefined : { opacity: 0, scale: 0.94, y: 12 }}
        transition={{
          type: "spring",
          stiffness: 340,
          damping: 24,
        }}
        className="relative w-full max-w-md pt-20 my-auto"
      >
        {/* Cartoon mascot leaping out in front of the pop-up card */}
        <div className="relative z-20 flex flex-col items-center -mb-7 pointer-events-none">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 16, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              delay: 0.24,
              type: "spring",
              stiffness: 360,
              damping: 22,
            }}
            className="relative mb-3 px-4 py-2 rounded-2xl bg-[#047857] text-white shadow-lg border border-emerald-400/40 max-w-[260px] pointer-events-auto"
          >
            <p className="text-xs font-semibold text-center leading-snug">
              Hey! You should sign in with Google so your ledger stays backed up!
            </p>
            <span
              aria-hidden="true"
              className="absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-3 h-3 rotate-45 bg-[#047857] border-r border-b border-emerald-400/40"
            />
          </motion.div>

          <div className="pointer-events-auto">
            <ArthoCoinMascot mood="jump" size="md" showShadow={false} />
          </div>
        </div>

        {/* Center Spring Card */}
        <div className="relative z-10 rounded-3xl bg-[var(--surface-card)] border border-[var(--border-subtle)] shadow-2xl px-6 pb-6 pt-10 tablet:px-7 tablet:pb-7 text-center space-y-4">
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close sign-in reminder"
            className="absolute top-3 right-3 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="space-y-1.5">
            <div className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[var(--income-fg)]">
              <Cloud className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Cloud Backup Now Available</span>
            </div>
            <h2
              id="signin-nudge-title"
              className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)] [text-wrap:balance]"
            >
              Keep your money synced across devices
            </h2>
            <p className="type-body text-[var(--text-muted)]">
              Your existing entries stay right where they are. Connect your
              Google account to back them up safely in the cloud.
            </p>
          </div>

          {authError && (
            <p
              role="alert"
              className="type-meta font-medium text-[var(--expense-fg)]"
            >
              {authError}
            </p>
          )}

          <div className="space-y-2 pt-1">
            <GoogleSignInButton
              onClick={onSignInWithGoogle}
              signingIn={signingIn}
              variant="primary"
              className="w-full"
            />
            <button
              type="button"
              onClick={onDismiss}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
            >
              Maybe later
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
