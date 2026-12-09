import React from "react";
import { SettingsSectionId, SettingsSectionMeta } from "./settingsConfig";

interface SettingsPageLayoutProps {
  title: string;
  subtitle: string;
  sections: readonly SettingsSectionMeta[];
  activeSection: SettingsSectionId;
  onSelectSection: (id: SettingsSectionId) => void;
  children: React.ReactNode;
}

/**
 * Responsive shell for Settings:
 * - Mobile / Tablet (< 960px): compact horizontal section switcher + full-width stacked groups.
 * - Desktop (>= 960px): sticky section rail + readable-measure (660px) settings column.
 */
export const SettingsPageLayout: React.FC<SettingsPageLayoutProps> = ({
  title,
  subtitle,
  sections,
  activeSection,
  onSelectSection,
  children,
}) => {
  return (
    <div className="max-w-[920px] space-y-6 tablet:space-y-8">
      <header className="space-y-1">
        <h1 className="type-page-title text-[var(--text-primary)]">{title}</h1>
        <p className="type-body text-[var(--text-muted)]">{subtitle}</p>
      </header>

      {/* Mobile & Tablet quick-jump bar */}
      {sections.length > 1 && (
        <nav
          aria-label="Settings sections"
          className="desktop:hidden flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1"
        >
          {sections.map((section) => {
            const isActive = activeSection === section.id;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => onSelectSection(section.id)}
                aria-current={isActive ? "true" : undefined}
                className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  isActive
                    ? "bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-xs font-semibold"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
                }`}
              >
                {section.label}
              </button>
            );
          })}
        </nav>
      )}

      {/* Desktop 2-column split / Single readable column on narrower screens */}
      <div className="desktop:grid desktop:grid-cols-[196px_minmax(0,1fr)] desktop:gap-8 desktop:items-start">
        {sections.length > 1 && (
          <nav
            aria-label="Settings categories"
            className="hidden desktop:flex flex-col gap-1 sticky top-6"
          >
            {sections.map((section) => {
              const isActive = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => onSelectSection(section.id)}
                  aria-current={isActive ? "true" : undefined}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                    isActive
                      ? "bg-[var(--accent-soft)] text-[var(--accent-fg)] font-semibold"
                      : "text-[var(--text-muted)] font-medium hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  {section.label}
                </button>
              );
            })}
          </nav>
        )}

        <div className="min-w-0 max-w-[660px] space-y-7 tablet:space-y-8">
          {children}
        </div>
      </div>
    </div>
  );
};

interface SettingsGroupProps {
  id: SettingsSectionId;
  title: string;
  description?: string;
  children: React.ReactNode;
}

/**
 * Logical settings group: a restrained heading outside a single shared card
 * container so related rows share hairline dividers instead of duplicating cards.
 */
export const SettingsGroup: React.FC<SettingsGroupProps> = ({
  id,
  title,
  description,
  children,
}) => {
  const headingId = `settings-group-${id}`;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="scroll-mt-6 space-y-3"
    >
      <div className="px-0.5 space-y-0.5">
        <h2
          id={headingId}
          className="type-feature-title text-[var(--text-primary)]"
        >
          {title}
        </h2>
        {description && (
          <p className="type-meta text-[var(--text-muted)]">{description}</p>
        )}
      </div>

      <div className="artho-card rounded-xl divide-y divide-[var(--divider-subtle)]">
        {children}
      </div>
    </section>
  );
};

interface SettingsRowProps {
  title: string;
  description?: string;
  htmlFor?: string;
  layout?: "inline" | "stacked";
  children: React.ReactNode;
}

/**
 * Individual setting row inside a SettingsGroup.
 * Stacks cleanly for narrow mobile widths while staying aligned on desktop.
 */
export const SettingsRow: React.FC<SettingsRowProps> = ({
  title,
  description,
  htmlFor,
  layout = "inline",
  children,
}) => {
  const LabelTag = htmlFor ? "label" : "span";

  if (layout === "stacked") {
    return (
      <div className="p-4 tablet:px-5 tablet:py-4 space-y-3">
        <div className="space-y-0.5">
          <LabelTag
            {...(htmlFor ? { htmlFor } : {})}
            className="block type-tx-title text-[var(--text-primary)]"
          >
            {title}
          </LabelTag>
          {description && (
            <p className="type-body text-[var(--text-muted)]">{description}</p>
          )}
        </div>
        <div>{children}</div>
      </div>
    );
  }

  return (
    <div className="p-4 tablet:px-5 tablet:py-4 flex flex-col gap-3.5 tablet:flex-row tablet:items-center tablet:justify-between tablet:gap-6">
      <div className="min-w-0 space-y-0.5">
        <LabelTag
          {...(htmlFor ? { htmlFor } : {})}
          className="block type-tx-title text-[var(--text-primary)]"
        >
          {title}
        </LabelTag>
        {description && (
          <p className="type-body text-[var(--text-muted)]">{description}</p>
        )}
      </div>

      <div className="shrink-0 w-full tablet:w-auto">{children}</div>
    </div>
  );
};

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
}

interface SettingsSegmentedControlProps<T extends string> {
  ariaLabel: string;
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
}

export function SettingsSegmentedControl<T extends string>({
  ariaLabel,
  value,
  options,
  onChange,
}: SettingsSegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="grid grid-cols-2 tablet:inline-flex items-center p-1 rounded-lg border gap-1 w-full tablet:w-auto"
      style={{
        backgroundColor: "var(--surface-subtle)",
        borderColor: "var(--border-subtle)",
      }}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            className={`min-h-[40px] tablet:min-h-[34px] px-3.5 py-1.5 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
              active
                ? "bg-[var(--surface-card)] text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
