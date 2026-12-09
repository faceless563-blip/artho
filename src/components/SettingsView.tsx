import React, { useEffect, useState } from "react";
import { Check, Download, Moon, Sun } from "lucide-react";
import { validateProfileName } from "../utils/finance";
import {
  SETTINGS_SECTIONS,
  SettingsSectionId,
  resolveNextDarkModeToggle,
} from "./settings/settingsConfig";
import {
  SettingsGroup,
  SettingsPageLayout,
  SettingsRow,
  SettingsSegmentedControl,
} from "./settings/SettingsPrimitives";

interface SettingsViewProps {
  profileName: string;
  onSaveProfileName: (name: string) => void;
  darkModeEnabled: boolean;
  onToggleDarkMode: () => void;
  startingBalancePoisha?: number;
  onSaveStartingBalance?: (poisha: number) => void;
  transactionCount: number;
  onExportCsv: () => void;
}

const THEME_OPTIONS = [
  { value: "light" as const, label: "Light", icon: Sun },
  { value: "dark" as const, label: "Dark", icon: Moon },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  profileName,
  onSaveProfileName,
  darkModeEnabled,
  onToggleDarkMode,
  transactionCount,
  onExportCsv,
}) => {
  const [activeSection, setActiveSection] =
    useState<SettingsSectionId>("profile");
  const [nameInput, setNameInput] = useState(profileName);
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSaved, setNameSaved] = useState(false);

  useEffect(() => {
    setNameInput(profileName);
  }, [profileName]);

  const handleSelectSection = (id: SettingsSectionId) => {
    setActiveSection(id);
    if (typeof document === "undefined") return;
    const target = document.getElementById(id);
    if (!target) return;
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({
      behavior: reducedMotion ? "auto" : "smooth",
      block: "start",
    });
  };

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

  const handleThemeSelect = (targetMode: "light" | "dark") => {
    if (resolveNextDarkModeToggle(darkModeEnabled, targetMode)) {
      onToggleDarkMode();
    }
  };

  const profileMeta = SETTINGS_SECTIONS[0];
  const appearanceMeta = SETTINGS_SECTIONS[1];
  const ledgerMeta = SETTINGS_SECTIONS[2];

  return (
    <SettingsPageLayout
      title="Settings"
      subtitle="Personal preferences and workspace defaults."
      sections={SETTINGS_SECTIONS}
      activeSection={activeSection}
      onSelectSection={handleSelectSection}
    >
      {/* Profile */}
      <SettingsGroup
        id={profileMeta.id}
        title={profileMeta.label}
        description={profileMeta.description}
      >
        <form onSubmit={handleSaveName}>
          <SettingsRow
            title="Display Name"
            description="Shown in dashboard greetings (optional, up to 40 characters)."
            htmlFor="settings-display-name"
            layout="stacked"
          >
            <div className="flex flex-col tablet:flex-row gap-2.5">
              <input
                id="settings-display-name"
                type="text"
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  setNameError(null);
                  if (nameSaved) setNameSaved(false);
                }}
                maxLength={45}
                placeholder="Enter your name"
                className="flex-1 min-h-[44px] tablet:min-h-[40px] px-3.5 py-2 rounded-lg text-sm border text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                style={{
                  backgroundColor: "var(--input-bg)",
                  borderColor: "var(--input-border)",
                }}
              />
              <button
                type="submit"
                className="min-h-[44px] tablet:min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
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
                className="type-meta font-medium text-[var(--expense-fg)] mt-2"
              >
                {nameError}
              </p>
            )}
          </SettingsRow>
        </form>
      </SettingsGroup>

      {/* Appearance */}
      <SettingsGroup
        id={appearanceMeta.id}
        title={appearanceMeta.label}
        description={appearanceMeta.description}
      >
        <SettingsRow
          title="Theme"
          description="Switch between light and dark surface contrast."
          layout="inline"
        >
          <SettingsSegmentedControl
            ariaLabel="Theme"
            value={darkModeEnabled ? "dark" : "light"}
            options={THEME_OPTIONS}
            onChange={handleThemeSelect}
          />
        </SettingsRow>
      </SettingsGroup>

      {/* Ledger */}
      <SettingsGroup
        id={ledgerMeta.id}
        title={ledgerMeta.label}
        description={ledgerMeta.description}
      >
        <SettingsRow
          title="Export CSV"
          description={`Download opening balance and ${transactionCount} ${transactionCount === 1 ? "entry" : "entries"} as an RFC 4180 file.`}
          layout="inline"
        >
          <button
            type="button"
            onClick={onExportCsv}
            className="w-full tablet:w-auto min-h-[44px] tablet:min-h-[38px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-[var(--input-border)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Export CSV</span>
          </button>
        </SettingsRow>
      </SettingsGroup>
    </SettingsPageLayout>
  );
};
