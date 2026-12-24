"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import { type JSX, useEffect, useRef, useState } from "react";
import { OneCartLockup } from "@/components/OneCartLogo";
import { usePwaInstall } from "@/components/PwaRegistrar";
import {
  getCleanUrlAfterPwaLaunch,
  type LaunchSplashReason,
  shouldShowLaunchSplash,
  SPLASH_SESSION_KEY,
} from "@/lib/launch-splash";

export function LaunchSplash(): JSX.Element {
  const pathname = usePathname() ?? "/";
  const shouldReduceMotion = Boolean(useReducedMotion());
  const { installSplashSignal } = usePwaInstall();

  const [visible, setVisible] = useState(false);
  const [reason, setReason] = useState<LaunchSplashReason>(null);
  const evaluatedMountRef = useRef(false);
  const lastInstallSignalRef = useRef(0);

  useEffect(() => {
    if (evaluatedMountRef.current || typeof window === "undefined") return;
    evaluatedMountRef.current = true;

    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);

    let alreadyPlayed = false;
    try {
      alreadyPlayed = sessionStorage.getItem(SPLASH_SESSION_KEY) === "1";
    } catch {
      alreadyPlayed = false;
    }

    const decision = shouldShowLaunchSplash({
      pathname,
      search: window.location.search,
      isStandalone,
      alreadyPlayed,
      justInstalled: false,
    });

    if (decision.shouldShow) {
      setReason(decision.reason);
      setVisible(true);

      if (decision.reason === "pwa-launch") {
        try {
          sessionStorage.setItem(SPLASH_SESSION_KEY, "1");
        } catch {
          // Ignore storage errors in restricted contexts
        }
        const cleanUrl = getCleanUrlAfterPwaLaunch(
          window.location.pathname,
          window.location.search,
          window.location.hash
        );
        if (cleanUrl) {
          window.history.replaceState(null, "", cleanUrl);
        }
      }
    } else {
      delete document.documentElement.dataset.launchSplash;
    }
  }, [pathname]);

  useEffect(() => {
    if (!visible || typeof document === "undefined") return;
    delete document.documentElement.dataset.launchSplash;
  }, [visible]);

  useEffect(() => {
    if (installSplashSignal <= lastInstallSignalRef.current) return;
    lastInstallSignalRef.current = installSplashSignal;
    setReason("installed");
    setVisible(true);
  }, [installSplashSignal]);

  useEffect(() => {
    if (!visible) return;

    const durationMs = shouldReduceMotion ? 480 : 1150;
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, durationMs);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setVisible(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [visible, shouldReduceMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="onecart-launch-splash"
          role="status"
          aria-label="Launching OneCart"
          onClick={() => setVisible(false)}
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: shouldReduceMotion ? 0.16 : 0.34,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{ backgroundImage: "var(--tex-cotton)" }}
          className="fixed inset-0 z-50 flex cursor-pointer select-none flex-col items-center justify-center bg-[var(--color-paper)] text-[var(--color-ink)]"
        >
          <motion.div
            initial={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.94, y: 10 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 1.06, y: -14 }
            }
            transition={{
              duration: shouldReduceMotion ? 0.16 : 0.34,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <OneCartLockup
              animated
              reducedMotion={shouldReduceMotion}
              subtitle={
                reason === "installed"
                  ? "Installed · Opening your cart"
                  : undefined
              }
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
