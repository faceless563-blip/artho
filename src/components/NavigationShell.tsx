import React, { useState } from "react";
import {
  ArrowLeftRight,
  BarChart3,
  Home,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  Target,
  Wallet,
} from "lucide-react";
import { motion } from "framer-motion";
import { ARTHO_LOGO_PRIMARY, GHIBLI_GOALS_MEADOW } from "../constants/assets";
import { AppView } from "../types/ledger";
import { PWAInstallButton } from "./PWAInstallButton";

interface NavigationShellProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  profileName: string;
  darkModeEnabled: boolean;
  onToggleDarkMode: () => void;
  activeLogoUrl?: string;
  topSearchQuery: string;
  onTopSearchChange: (q: string) => void;
  onTopSearchSubmit: () => void;
  onOpenAddTransaction: () => void;
  onOpenBdtInfo: () => void;
  onOpenLedgerStatus?: () => void;
  onOpenProfileEdit: () => void;
  userPhotoUrl?: string | null;
  userEmail?: string | null;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  mobileAriaLabel: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: "dashboard", label: "Dashboard", mobileAriaLabel: "Home", icon: Home },
  {
    id: "transactions",
    label: "Transactions",
    mobileAriaLabel: "Transactions",
    icon: ArrowLeftRight,
  },
  {
    id: "goals",
    label: "Goals",
    mobileAriaLabel: "Goals",
    icon: Target,
  },
  {
    id: "accounts",
    label: "Accounts",
    mobileAriaLabel: "Accounts",
    icon: Wallet,
  },
  {
    id: "analytics",
    label: "Analytics",
    mobileAriaLabel: "Analytics",
    icon: BarChart3,
  },
];

const MOBILE_NAV_ITEMS = NAV_ITEMS.filter((item) => item.id !== "transactions");

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "A";
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function getMobilePageTitle(view: AppView): string {
  switch (view) {
    case "dashboard":
      return "Artho";
    case "transactions":
      return "Transactions";
    case "goals":
      return "Goals";
    case "accounts":
      return "Accounts";
    case "analytics":
      return "Analytics";
    case "settings":
      return "Settings";
  }
}

export const NavigationShell: React.FC<NavigationShellProps> = ({
  activeView,
  onNavigate,
  profileName,
  darkModeEnabled,
  onToggleDarkMode,
  activeLogoUrl,
  topSearchQuery,
  onTopSearchChange,
  onTopSearchSubmit,
  onOpenAddTransaction,
  onOpenBdtInfo,
  onOpenProfileEdit,
  userPhotoUrl,
  userEmail,
  children,
}) => {
  const [sidebarImgError, setSidebarImgError] = useState(false);
  const initials = getInitials(profileName);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      onTopSearchSubmit();
    }
  };

  return (
    <div className="min-h-screen flex bg-[var(--bg-page)] text-[var(--text-primary)]">
      {/* ==================================================================== */}
      {/* DESKTOP SIDEBAR (>= 960px, fixed 248px)                              */}
      {/* ==================================================================== */}
      <aside
        aria-label="Primary navigation"
        className="hidden desktop:flex flex-col justify-between w-[248px] shrink-0 sticky top-0 h-screen px-4 py-5 border-r"
        style={{
          backgroundColor: "var(--sidebar-bg)",
          borderColor: "var(--sidebar-border)",
          color: "var(--sidebar-text)",
        }}
      >
        <div>
          {/* Brand lockup */}
          <div className="flex items-center gap-3 px-2 mb-6">
            <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0 bg-white p-0.5 border border-white/20 shadow-md flex items-center justify-center">
              <img
                src={activeLogoUrl || ARTHO_LOGO_PRIMARY}
                alt="Artho Logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <div className="min-w-0">
              <p className="font-display text-[15px] font-bold tracking-tight leading-tight text-white">
                Artho
              </p>
              <p
                className="type-meta truncate"
                style={{ color: "var(--sidebar-muted)" }}
              >
                Personal Finance
              </p>
            </div>
          </div>

          {/* 4 Nav Links */}
          <nav className="space-y-1" aria-label="Main sections">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    isActive
                      ? "bg-[#1E233C] text-white"
                      : "hover:bg-white/[0.04]"
                  }`}
                  style={{
                    color: isActive ? "#FFFFFF" : "var(--sidebar-muted)",
                  }}
                >
                  <Icon
                    className="w-[18px] h-[18px] shrink-0"
                    strokeWidth={isActive ? 2.1 : 1.75}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Goals Preview + Theme + Profile separated by clean hairlines */}
        <div
          className="pt-4 space-y-3 border-t"
          style={{ borderColor: "var(--sidebar-border)" }}
        >
          <div className="px-1 space-y-2">
            <div className="h-[68px] rounded-lg overflow-hidden bg-[#1B1F36] flex items-center justify-center">
              {!sidebarImgError ? (
                <img
                  src={GHIBLI_GOALS_MEADOW}
                  alt="Savings goals meadow jar"
                  referrerPolicy="no-referrer"
                  onError={() => setSidebarImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Target className="w-5 h-5 text-[#8F96B2]" />
              )}
            </div>
            <div>
              <p className="font-display text-[13px] font-bold tracking-tight text-white">
                Savings Goals
              </p>
              <p
                className="type-meta mt-0.5 leading-snug"
                style={{ color: "var(--sidebar-muted)" }}
              >
                Target jars for planned goals.
              </p>
            </div>
          </div>

          <div
            className="pt-3 border-t space-y-1"
            style={{ borderColor: "var(--sidebar-border)" }}
          >
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label="Toggle dark mode"
              className="w-full flex items-center justify-between px-2 py-2 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer hover:bg-white/[0.04]"
              style={{ color: "var(--sidebar-text)" }}
            >
              <span className="flex items-center gap-2.5">
                {darkModeEnabled ? (
                  <Moon className="w-4 h-4 text-[#8F96B2]" />
                ) : (
                  <Sun className="w-4 h-4 text-[#8F96B2]" />
                )}
                <span>{darkModeEnabled ? "Dark Mode" : "Light Mode"}</span>
              </span>
              <span
                className={`w-8 h-4 rounded-full p-0.5 transition-colors flex items-center ${
                  darkModeEnabled
                    ? "bg-[#4F46E5] justify-end"
                    : "bg-white/20 justify-start"
                }`}
              >
                <span className="w-3 h-3 rounded-full bg-white" />
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenProfileEdit}
              className="w-full flex items-center gap-2.5 px-2 py-2 rounded-lg text-left transition-colors duration-150 cursor-pointer hover:bg-white/[0.04]"
            >
              {userPhotoUrl ? (
                <img
                  src={userPhotoUrl}
                  alt={profileName || "User avatar"}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-full shrink-0 object-cover border border-white/15"
                />
              ) : (
                <div
                  className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs font-semibold text-white"
                  style={{ backgroundColor: "#282F52" }}
                >
                  {initials}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="type-label font-semibold text-white truncate">
                  {profileName.trim() || "Set profile name"}
                </p>
                <p
                  className="type-meta truncate"
                  style={{ color: "var(--sidebar-muted)" }}
                >
                  {userEmail ? userEmail : "Primary Account · BDT"}
                </p>
              </div>
            </button>
          </div>
        </div>
      </aside>

      {/* ==================================================================== */}
      {/* TABLET NAVIGATION RAIL (600px–959px)                                 */}
      {/* ==================================================================== */}
      <aside
        aria-label="Tablet navigation rail"
        className="hidden tablet:flex desktop:hidden flex-col items-center justify-between w-[80px] shrink-0 sticky top-0 h-screen py-4 px-2 border-r"
        style={{
          backgroundColor: "var(--sidebar-bg)",
          borderColor: "var(--sidebar-border)",
          color: "var(--sidebar-text)",
        }}
      >
        <div className="flex flex-col items-center gap-4 w-full">
          <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0 bg-white p-0.5 border border-white/20 shadow-md flex items-center justify-center">
            <img
              src={activeLogoUrl || ARTHO_LOGO_PRIMARY}
              alt="Artho Logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain rounded-lg"
            />
          </div>

          <button
            type="button"
            onClick={onOpenAddTransaction}
            aria-label="Add transaction"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-white cursor-pointer hover:brightness-110 transition-colors"
            style={{ backgroundColor: "#4338CA" }}
          >
            <Plus className="w-5 h-5" />
          </button>

          <nav className="flex flex-col items-center gap-1 w-full mt-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={`w-full py-2 px-1 rounded-lg flex flex-col items-center gap-1 transition-colors duration-150 cursor-pointer ${
                    isActive ? "bg-[#1E233C] text-white" : "hover:bg-white/[0.04]"
                  }`}
                  style={{
                    color: isActive ? "#FFFFFF" : "var(--sidebar-muted)",
                  }}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[10px] font-medium leading-none">
                    {item.id === "transactions" ? "Ledger" : item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label="Toggle dark mode"
            className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-white/[0.04] cursor-pointer text-[#8F96B2]"
          >
            {darkModeEnabled ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenProfileEdit}
            aria-label="Edit profile name"
            className="w-8 h-8 rounded-full overflow-hidden flex items-center justify-center text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: "#282F52" }}
          >
            {userPhotoUrl ? (
              <img
                src={userPhotoUrl}
                alt={profileName || "User avatar"}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              initials
            )}
          </button>
        </div>
      </aside>

      {/* ==================================================================== */}
      {/* MAIN WORKSPACE CONTENT                                               */}
      {/* ==================================================================== */}
      <div className="relative flex-1 min-w-0 flex flex-col">
        {/* Desktop & Tablet Top Utility Bar (>= 600px) */}
        <header className="hidden tablet:flex items-center justify-between gap-4 px-6 desktop:px-8 pt-5 pb-3 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]">
          <div className="relative flex-1 max-w-[340px]">
            <Search
              className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={topSearchQuery}
              onChange={(e) => onTopSearchChange(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search transactions..."
              aria-label="Search transactions"
              className="w-full pl-9 pr-3.5 py-2 rounded-lg text-sm bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={onOpenBdtInfo}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors duration-150 cursor-pointer whitespace-nowrap"
            >
              ৳ BDT
            </button>

            <button
              type="button"
              onClick={() => onNavigate("settings")}
              aria-label="Settings"
              aria-current={activeView === "settings" ? "page" : undefined}
              className={`w-9 h-9 rounded-lg flex items-center justify-center border transition-colors duration-150 cursor-pointer ${
                activeView === "settings"
                  ? "bg-[var(--accent)] border-[var(--accent)] text-white"
                  : "bg-[var(--surface-card)] border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenAddTransaction}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 transition-colors duration-150 cursor-pointer whitespace-nowrap bg-[var(--accent)] hover:bg-[var(--accent-hover)]"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>

            <button
              type="button"
              onClick={onOpenProfileEdit}
              aria-label="Edit profile name"
              className="w-9 h-9 rounded-lg overflow-hidden flex items-center justify-center text-xs font-semibold bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:brightness-95 cursor-pointer shrink-0"
            >
              {userPhotoUrl ? (
                <img
                  src={userPhotoUrl}
                  alt={profileName || "User avatar"}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </button>
          </div>
        </header>

        {/* Dedicated Mobile Compact Header (< 600px) */}
        <header className="flex tablet:hidden items-center justify-between gap-3 px-4 pt-3 pb-2 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 bg-white p-0.5 border border-white/20 shadow-sm flex items-center justify-center">
              <img
                src={activeLogoUrl || ARTHO_LOGO_PRIMARY}
                alt="Artho Logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-md"
              />
            </div>
            <span className="font-display text-[18px] font-bold tracking-tight text-[var(--text-primary)] truncate">
              {getMobilePageTitle(activeView)}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label="Toggle dark mode"
              className="w-10 h-10 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {darkModeEnabled ? (
                <Moon className="w-[18px] h-[18px]" />
              ) : (
                <Sun className="w-[18px] h-[18px]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onNavigate("settings")}
              aria-label="Settings"
              aria-current={activeView === "settings" ? "page" : undefined}
              className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors duration-150 cursor-pointer ${
                activeView === "settings"
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Settings className="w-[18px] h-[18px]" />
            </button>
            <button
              type="button"
              onClick={onOpenProfileEdit}
              aria-label="Edit profile name"
              className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center text-xs font-semibold bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)] cursor-pointer"
            >
              {userPhotoUrl ? (
                <img
                  src={userPhotoUrl}
                  alt={profileName || "User avatar"}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </button>
          </div>
        </header>

        {/* Scrollable Content Container */}
        <main className="relative flex-1 px-4 tablet:px-6 desktop:px-8 pt-6 pb-[calc(104px+env(safe-area-inset-bottom,0px))] tablet:pb-10 max-w-[1280px] w-full mx-auto">
          {children}
        </main>

        {/* ================================================================== */}
        {/* MOBILE FROSTED NAV PILL + DOCKED + ACTION CIRCLE CLUSTER           */}
        {/* ================================================================== */}
        <div className="tablet:hidden fixed bottom-[calc(24px+env(safe-area-inset-bottom,0px))] inset-x-0 mx-auto z-40 w-fit max-w-[calc(100%-24px)] flex items-center justify-center gap-2.5">
          <nav
            aria-label="Mobile bottom navigation"
            data-testid="mobile-floating-dock"
            className="rounded-full px-1.5 py-1 artho-dock"
          >
            <div className="flex items-center justify-center gap-1">
              {MOBILE_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    aria-label={item.mobileAriaLabel}
                    aria-current={isActive ? "page" : undefined}
                    className="relative w-12 h-11 rounded-full flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  >
                    {isActive && (
                      <motion.span
                        layoutId="mobile-dock-pill"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-full artho-dock-active-pill"
                      />
                    )}
                    <motion.span
                      animate={{ scale: isActive ? 1.06 : 1 }}
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 28,
                      }}
                      className={`relative z-10 flex items-center justify-center transition-colors ${
                        isActive
                          ? "text-[var(--accent-fg)] dark:text-white"
                          : "text-[#42485E] dark:text-[#C8CEE3]"
                      }`}
                    >
                      <Icon
                        className="w-5 h-5"
                        strokeWidth={isActive ? 2.35 : 1.75}
                      />
                    </motion.span>
                  </button>
                );
              })}
            </div>
          </nav>

          <button
            type="button"
            onClick={onOpenAddTransaction}
            aria-label="Add transaction"
            data-testid="mobile-fab"
            className="w-[54px] h-[54px] shrink-0 rounded-full flex items-center justify-center text-white cursor-pointer active:scale-95 transition-transform shadow-[0_10px_26px_-6px_rgba(67,56,202,0.52)] border border-white/20"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Plus className="w-[22px] h-[22px]" strokeWidth={2.35} />
          </button>
        </div>
      </div>
    </div>
  );
};
