"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface PwaContextValue {
  canInstall: boolean;
  isStandalone: boolean;
  installSplashSignal: number;
  promptInstall: () => Promise<void>;
}

const PwaContext = createContext<PwaContextValue>({
  canInstall: false,
  isStandalone: false,
  installSplashSignal: 0,
  promptInstall: async () => {},
});

export function usePwaInstall() {
  return useContext(PwaContext);
}

function detectStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [installSplashSignal, setInstallSplashSignal] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;

    setIsStandalone(detectStandaloneMode());

    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV === "production") {
        navigator.serviceWorker.register("/sw.js").catch(() => {
          // Ignore registration errors in unsupported contexts
        });
      } else {
        navigator.serviceWorker
          .getRegistrations()
          .then((registrations) =>
            Promise.all(registrations.map((reg) => reg.unregister()))
          )
          .catch(() => {
            // Ignore cleanup errors in dev
          });

        if ("caches" in window) {
          caches
            .keys()
            .then((keys) =>
              Promise.all(
                keys
                  .filter((key) => key.startsWith("onecart-shell-"))
                  .map((key) => caches.delete(key))
              )
            )
            .catch(() => {
              // Ignore cache cleanup errors in dev
            });
        }
      }
    }

    const standaloneQuery = window.matchMedia("(display-mode: standalone)");
    const fullscreenQuery = window.matchMedia("(display-mode: fullscreen)");
    const handleDisplayModeChange = () => {
      setIsStandalone(detectStandaloneMode());
    };

    standaloneQuery.addEventListener?.("change", handleDisplayModeChange);
    fullscreenQuery.addEventListener?.("change", handleDisplayModeChange);

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(detectStandaloneMode());
      setInstallSplashSignal((n) => n + 1);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      standaloneQuery.removeEventListener?.("change", handleDisplayModeChange);
      fullscreenQuery.removeEventListener?.("change", handleDisplayModeChange);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  }, [deferredPrompt]);

  return (
    <PwaContext.Provider
      value={{
        canInstall: deferredPrompt !== null,
        isStandalone,
        installSplashSignal,
        promptInstall,
      }}
    >
      {children}
    </PwaContext.Provider>
  );
}
