import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { FirestoreErrorInfo, firebaseConfig } from "../firebase";

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
  quotaUpgradeUrl: string | null;
}

function parseErrorPresentation(error: Error): {
  message: string;
  quotaUpgradeUrl: string | null;
} {
  try {
    const parsed = JSON.parse(error.message) as Partial<FirestoreErrorInfo>;
    if (parsed && typeof parsed.error === "string") {
      if (parsed.error.includes("Quota exceeded")) {
        const isFreeDailyQuota = parsed.error.includes("Free daily");
        return {
          message:
            "Cloud sync daily quota has been reached. Quota resets daily at midnight Pacific.",
          quotaUpgradeUrl: isFreeDailyQuota
            ? `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`
            : null,
        };
      }
      if (parsed.error.toLowerCase().includes("permission")) {
        return {
          message:
            "A cloud permission check prevented that request. Reload the app or sign in again to refresh your session.",
          quotaUpgradeUrl: null,
        };
      }
      return {
        message: parsed.error,
        quotaUpgradeUrl: null,
      };
    }
  } catch {
    // Non-JSON runtime error
  }

  return {
    message:
      error.message || "An unexpected error occurred while rendering Artho.",
    quotaUpgradeUrl: null,
  };
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: null,
      quotaUpgradeUrl: null,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const presentation = parseErrorPresentation(error);
    return {
      hasError: true,
      errorMessage: presentation.message,
      quotaUpgradeUrl: presentation.quotaUpgradeUrl,
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error("Application ErrorBoundary caught:", error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg-page)] text-[var(--text-primary)]">
          <div
            role="alert"
            className="artho-card max-w-md w-full rounded-2xl p-6 space-y-4 shadow-xl border border-[var(--border-subtle)]"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center bg-[var(--expense-soft)] text-[var(--expense-fg)]">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="type-section-heading text-[var(--text-primary)]">
                  Something went wrong
                </h1>
                <p className="type-body text-[var(--text-muted)] mt-1 break-words">
                  {this.state.errorMessage}
                </p>
              </div>
            </div>

            {this.state.quotaUpgradeUrl && (
              <a
                href={this.state.quotaUpgradeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-xs font-semibold text-[var(--accent-fg)] hover:underline"
              >
                Open Firebase database quota details
              </a>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() =>
                  this.setState({
                    hasError: false,
                    errorMessage: null,
                    quotaUpgradeUrl: null,
                  })
                }
                className="px-3.5 py-2 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                Dismiss
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload Artho</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
