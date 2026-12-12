import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { FirebaseProvider } from "./contexts/FirebaseContext";
import "./index.css";

// Ensure installed PWAs immediately switch onto newly activated Service Worker updates
if (typeof window !== "undefined" && "serviceWorker" in navigator) {
  if (navigator.serviceWorker.controller) {
    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
  }
  void navigator.serviceWorker
    .getRegistrations()
    .then((regs) => {
      regs.forEach((reg) => {
        void reg.update().catch(() => {});
      });
    })
    .catch(() => {});
}

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <FirebaseProvider>
      <App />
    </FirebaseProvider>
  </ErrorBoundary>,
);
