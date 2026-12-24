"use client";

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { useState, type JSX, type MouseEvent } from "react";
import { usePwaInstall } from "@/components/PwaRegistrar";
import { ShowcaseCardArt, type ShowcaseVariant } from "@/components/ShowcaseCardArt";
import { Button, Icon, Pill, Surface, type IconName } from "@/components/ui";
import { formatPrice } from "@/lib/format";

interface FeatureRow {
  icon: IconName;
  title: string;
  body: string;
}

const FEATURE_ROWS: FeatureRow[] = [
  {
    icon: "share",
    title: "System share sheet",
    body: "Send any product link straight from Amazon, Myntra, or Safari.",
  },
  {
    icon: "shield-check",
    title: "Local-first IndexedDB",
    body: "Your cart stays in your browser with zero account required.",
  },
  {
    icon: "search",
    title: "Instant search and filters",
    body: "Locate any saved piece by store, size, or status right away.",
  },
];

interface TriggerParcel {
  store: "Amazon" | "Myntra" | "Flipkart" | "Zara";
  title: string;
  priceAmount: number;
  variant: ShowcaseVariant;
  dotColor: string;
}

const TRIGGER_PARCELS: TriggerParcel[] = [
  {
    store: "Amazon",
    title: "Architect Task Lamp",
    priceAmount: 4290,
    variant: "lamp",
    dotColor: "var(--color-ink)",
  },
  {
    store: "Myntra",
    title: "Pure Linen Shirt",
    priceAmount: 2799,
    variant: "shirt",
    dotColor: "var(--color-accent-2)",
  },
  {
    store: "Flipkart",
    title: "New Balance 574",
    priceAmount: 6499,
    variant: "sneaker",
    dotColor: "var(--color-ink-2)",
  },
  {
    store: "Zara",
    title: "Cotton Twill Overshirt",
    priceAmount: 3590,
    variant: "overshirt",
    dotColor: "var(--color-ink)",
  },
];

export function PwaFeature3D({
  onOpenShareHelp,
}: {
  onOpenShareHelp: () => void;
}): JSX.Element {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const { canInstall, promptInstall } = usePwaInstall();

  const [activeParcelIdx, setActiveParcelIdx] = useState(1);
  const [pulseCount, setPulseCount] = useState(0);

  const rawX = useMotionValue(4);
  const rawY = useMotionValue(-8);
  const tiltX = useSpring(rawX, { stiffness: 210, damping: 24 });
  const tiltY = useSpring(rawY, { stiffness: 210, damping: 24 });

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    rawY.set(-8 + (px - 0.5) * 14);
    rawX.set(4 + (0.5 - py) * 10);
  };

  const handleMouseLeave = () => {
    rawX.set(4);
    rawY.set(-8);
  };

  const activeParcel = TRIGGER_PARCELS[activeParcelIdx] ?? TRIGGER_PARCELS[0];

  const handleTrigger = (idx: number) => {
    setActiveParcelIdx(idx);
    setPulseCount((prev) => prev + 1);
  };

  return (
    <section
      id="pwa"
      aria-labelledby="pwa-heading"
      className="mx-auto max-w-[1400px] px-4 py-16 sm:px-8 sm:py-24"
    >
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
        {/* Left editorial column */}
        <div className="lg:col-span-5">
          <h2
            id="pwa-heading"
            className="display-head text-3xl text-[var(--color-ink)] sm:text-4xl"
          >
            Install once. Share from anywhere.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)] sm:text-base">
            Add OneCart to your home screen so every shopping app shares
            directly into your local cart.
          </p>

          <div className="mt-7 flex flex-col gap-3">
            {FEATURE_ROWS.map((row) => (
              <Surface
                key={row.title}
                variant="cotton"
                rounded="card"
                className="flex items-start gap-3.5 border border-[var(--color-rule)] p-3.5"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent-2)]">
                  <Icon name={row.icon} size="sm" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--color-print)]">
                    {row.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--color-muted)]">
                    {row.body}
                  </p>
                </div>
              </Surface>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {canInstall && (
              <Button
                type="button"
                variant="ink"
                pill
                leftIcon="download"
                onClick={() => void promptInstall()}
              >
                Install app
              </Button>
            )}
            <Button
              type="button"
              variant="soft"
              pill
              leftIcon="help"
              onClick={onOpenShareHelp}
            >
              Share sheet guide
            </Button>
          </div>
        </div>

        {/* Right: Interactive 3D Tactile Share-Receiver Monolith */}
        <div className="flex flex-col items-center lg:col-span-7">
          <div
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{ perspective: prefersReducedMotion ? undefined : 1200 }}
            className="relative flex w-full max-w-[460px] flex-col items-center justify-center py-6"
          >
            {/* Floating 3D Architectural Monolith */}
            <motion.div
              style={{
                rotateX: prefersReducedMotion ? 0 : tiltX,
                rotateY: prefersReducedMotion ? 0 : tiltY,
                transformStyle: prefersReducedMotion ? "flat" : "preserve-3d",
              }}
              className="card-3d-slab relative flex w-full flex-col items-center rounded-3xl p-6 sm:p-8"
            >
              {/* Subtle architectural hairline ring behind monolith */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-4 rounded-2xl border border-[var(--color-hairline)]"
                style={{
                  transform: prefersReducedMotion ? undefined : "translateZ(-16px)",
                }}
              />

              {/* Top status strip */}
              <div
                className="relative z-10 flex w-full items-center justify-between gap-2"
                style={{
                  transform: prefersReducedMotion ? undefined : "translateZ(18px)",
                }}
              >
                <Pill variant="outline" size="sm" icon="share">
                  Share receiver
                </Pill>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`status-${activeParcel.store}-${pulseCount}`}
                    initial={
                      prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Pill variant="coral" size="sm" icon="check-circle">
                      Captured
                    </Pill>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Recessed coral capture slot + animated 3D parcel card */}
              <div
                className="press-groove relative mt-5 flex h-[236px] w-full items-center justify-center overflow-hidden p-4"
                style={{
                  transform: prefersReducedMotion ? undefined : "translateZ(10px)",
                }}
              >
                {/* Coral slot lip */}
                <div
                  aria-hidden="true"
                  className="absolute top-3 left-1/2 h-1.5 w-24 -translate-x-1/2 rounded-full bg-[var(--color-accent-2)] opacity-80"
                />

                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${activeParcel.store}-${pulseCount}`}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { y: -72, z: 72, rotateX: -14, scale: 0.94, opacity: 0 }
                    }
                    animate={{
                      y: 8,
                      z: 28,
                      rotateX: 0,
                      scale: 1,
                      opacity: 1,
                    }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { y: 24, opacity: 0, scale: 0.95 }
                    }
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.15 }
                        : { type: "spring", stiffness: 260, damping: 22 }
                    }
                    style={{
                      transformStyle: prefersReducedMotion
                        ? "flat"
                        : "preserve-3d",
                    }}
                    className="card-3d-slab flex w-full max-w-[280px] items-center gap-3 rounded-[var(--radius-card)] p-2.5"
                  >
                    <ShowcaseCardArt
                      variant={activeParcel.variant}
                      className="h-20 w-20 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <Pill
                        variant="outline"
                        size="sm"
                        dotColor={activeParcel.dotColor}
                      >
                        {activeParcel.store}
                      </Pill>
                      <p className="mt-1.5 truncate text-xs font-medium text-[var(--color-print)]">
                        {activeParcel.title}
                      </p>
                      <p className="fig-mono mt-0.5 text-xs font-semibold text-[var(--color-ink)]">
                        {formatPrice(activeParcel.priceAmount, "INR")}
                      </p>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* 4 interactive store trigger pills */}
              <div
                className="relative z-10 mt-5 flex flex-wrap items-center justify-center gap-2"
                style={{
                  transform: prefersReducedMotion ? undefined : "translateZ(20px)",
                }}
              >
                {TRIGGER_PARCELS.map((parcel, idx) => {
                  const active = idx === activeParcelIdx;
                  return (
                    <Button
                      key={parcel.store}
                      type="button"
                      variant={active ? "ink" : "soft"}
                      size="sm"
                      pill
                      aria-pressed={active}
                      onClick={() => handleTrigger(idx)}
                    >
                      {parcel.store}
                    </Button>
                  );
                })}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
