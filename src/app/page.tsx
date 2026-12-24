"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useReducedMotion } from "framer-motion";
import { useCallback, useState } from "react";
import { CinemaHeader } from "@/components/cinema/CinemaHeader";
import { CinemaSections } from "@/components/cinema/CinemaSections";
import type { PbrProductKey } from "@/components/cinema/glbLoader";
import { RealPbrStage } from "@/components/cinema/RealPbrStage";
import { Dialog, Surface } from "@/components/ui";
import { db } from "@/lib/db";

const DEFAULT_SNEAKER_VARIANTS = ["Midnight", "Beach", "Street"];

export default function LandingPage() {
  const shouldReduceMotion = useReducedMotion();
  const reducedMotion = Boolean(shouldReduceMotion);

  const [sneakerVariant, setSneakerVariant] = useState<string>("Midnight");
  const [sneakerVariants, setSneakerVariants] = useState<string[]>(
    DEFAULT_SNEAKER_VARIANTS
  );
  const [finaleProduct, setFinaleProduct] = useState<PbrProductKey>("sneaker");
  const [showShareHelp, setShowShareHelp] = useState(false);

  const itemCount = useLiveQuery(
    () => db.items.filter((i) => i.status !== "dropped").count(),
    [],
    0
  );

  const handleVariantsLoaded = useCallback((variants: string[]) => {
    if (variants.length === 0) return;
    setSneakerVariants(variants);
    setSneakerVariant((curr) =>
      variants.includes(curr) ? curr : variants[0]
    );
  }, []);

  return (
    <div
      suppressHydrationWarning
      className="relative min-h-screen bg-[var(--color-chapter-dark)] text-[var(--color-cinema-ink)]"
    >
      <CinemaHeader
        itemCount={itemCount ?? 0}
        onOpenShareHelp={() => setShowShareHelp(true)}
      />

      <RealPbrStage
        sneakerVariant={sneakerVariant}
        finaleProduct={finaleProduct}
        reducedMotion={reducedMotion}
        onVariantsLoaded={handleVariantsLoaded}
      />

      <CinemaSections
        sneakerVariant={sneakerVariant}
        sneakerVariants={sneakerVariants}
        onSelectSneakerVariant={setSneakerVariant}
        finaleProduct={finaleProduct}
        onSelectFinaleProduct={setFinaleProduct}
        onOpenShareHelp={() => setShowShareHelp(true)}
      />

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
