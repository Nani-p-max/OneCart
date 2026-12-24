"use client";

import { useLiveQuery } from "dexie-react-hooks";
import {
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import { useRef, useState } from "react";
import { CinemaCanvas3D } from "@/components/cinema/CinemaCanvas3D";
import { CinemaHeader } from "@/components/cinema/CinemaHeader";
import { CinemaOverlay } from "@/components/cinema/CinemaOverlay";
import { ScrollTrack } from "@/components/cinema/ScrollTrack";
import { Dialog, Surface } from "@/components/ui";
import { db } from "@/lib/db";

export default function LandingPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const reducedMotion = Boolean(shouldReduceMotion);

  const [activeAct, setActiveAct] = useState(1);
  const [showShareHelp, setShowShareHelp] = useState(false);

  const itemCount = useLiveQuery(
    () => db.items.filter((i) => i.status !== "dropped").count(),
    [],
    0
  );

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const act = Math.min(6, Math.max(1, Math.floor(latest * 6) + 1));
    setActiveAct((prev) => (prev === act ? prev : act));
  });

  return (
    <div
      ref={containerRef}
      suppressHydrationWarning
      className="relative min-h-screen bg-[var(--color-cinema-void)] text-[var(--color-cinema-ink)]"
    >
      <CinemaHeader
        activeAct={activeAct}
        itemCount={itemCount ?? 0}
        onOpenShareHelp={() => setShowShareHelp(true)}
      />

      <CinemaCanvas3D
        progress={scrollYProgress}
        activeAct={activeAct}
        reducedMotion={reducedMotion}
      />

      <CinemaOverlay
        progress={scrollYProgress}
        activeAct={activeAct}
        onOpenShareHelp={() => setShowShareHelp(true)}
      />

      <ScrollTrack progress={scrollYProgress} activeAct={activeAct} />

      <Dialog
        open={showShareHelp}
        onClose={() => setShowShareHelp(false)}
        title="Save from any app"
        icon="share"
      >
        <div className="space-y-3 text-sm leading-relaxed text-[var(--color-ink-2)]">
          <Surface variant="plain" rounded="card" className="space-y-1 p-3">
            <p className="font-medium text-[var(--color-print)]">
              Android (Chrome / Edge)
            </p>
            <p className="text-xs text-[var(--color-muted)]">
              Install OneCart to your home screen. Then tap Share inside
              Amazon, Myntra, Flipkart, or Zara and pick OneCart from the Android
              Share Sheet.
            </p>
          </Surface>

          <Surface variant="plain" rounded="card" className="space-y-1 p-3">
            <p className="font-medium text-[var(--color-print)]">
              iPhone & Desktop
            </p>
            <p className="text-xs text-[var(--color-muted)]">
              Copy the product link in your shopping app or browser, open
              OneCart, and tap Paste.
            </p>
          </Surface>
        </div>
      </Dialog>
    </div>
  );
}
