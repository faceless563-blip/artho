export type SettingsSectionId =
  | "account"
  | "profile"
  | "appearance"
  | "ledger";

export interface SettingsSectionMeta {
  id: SettingsSectionId;
  label: string;
  description: string;
}

/**
 * Declarative registry of Settings sections supported by the application.
 * New feature areas can append a section here and render a matching
 * <SettingsGroup> without altering page layout or navigation scaffolding.
 */
export const SETTINGS_SECTIONS: readonly SettingsSectionMeta[] = [
  {
    id: "account",
    label: "Cloud Sync",
    description: "Back up and sync your ledger across devices with Google.",
  },
  {
    id: "profile",
    label: "Profile",
    description: "How your name appears across the workspace.",
  },
  {
    id: "appearance",
    label: "Appearance",
    description: "Display theme preferences for this device.",
  },
  {
    id: "ledger",
    label: "Ledger",
    description: "Portable file export for your local records.",
  },
];

export function resolveNextDarkModeToggle(
  currentDarkMode: boolean,
  targetMode: "light" | "dark",
): boolean {
  const wantsDark = targetMode === "dark";
  return wantsDark !== currentDarkMode;
}
