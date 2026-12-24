"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { useRef, type JSX } from "react";
import { ShowcaseCardArt, type ShowcaseVariant } from "@/components/ShowcaseCardArt";
import { Button, LinkButton, Surface } from "@/components/ui";

interface TraySlab {
  variant: ShowcaseVariant;
  offsetX: number;
  restRotateZ: number;
  targetY: number;
  zDepth: number;
}

const TRAY_SLABS: TraySlab[] = [
  { variant: "shirt", offsetX: -126, restRotateZ: -11, targetY: -36, zDepth: 10 },
  { variant: "lamp", offsetX: -42, restRotateZ: -4, targetY: -54, zDepth: 28 },
  { variant: "sneaker", offsetX: 42, restRotateZ: 4, targetY: -52, zDepth: 34 },
  { variant: "overshirt", offsetX: 126, restRotateZ: 11, targetY: -34, zDepth: 14 },
];

export function ClosingFooter3D({
  onOpenShareHelp,
}: {
  onOpenShareHelp: () => void;
}): JSX.Element {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const trayRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: trayRef,
    offset: ["start end", "center center"],
  });

  const fanProgress = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <footer className="mx-auto max-w-[1400px] px-4 pt-8 pb-12 sm:px-8 sm:pb-16">
      <Surface
        variant="cta"
        rounded="3xl"
        className="relative overflow-hidden border border-[var(--color-rule)] px-6 py-12 text-center sm:px-12 sm:py-16"
      >
        {/* Scroll-triggered 3D Rising Cart Tray */}
        <div
          ref={trayRef}
          aria-hidden="true"
          style={{ perspective: prefersReducedMotion ? undefined : 1100 }}
          className="relative mx-auto mb-8 flex h-[170px] max-w-[440px] items-end justify-center"
        >
          <div
            className="relative flex h-full w-full items-end justify-center"
            style={{
              transformStyle: prefersReducedMotion ? "flat" : "preserve-3d",
            }}
          >
            {TRAY_SLABS.map((slab, idx) => (
              <RisingTrayCard
                key={slab.variant}
                slab={slab}
                index={idx}
                progress={fanProgress}
                reducedMotion={prefersReducedMotion}
              />
            ))}

            {/* Sleek coral-accented tray slot */}
            <div
              className="press-groove relative z-20 flex h-12 w-[310px] items-center justify-center rounded-2xl border border-[var(--color-rule-2)] sm:w-[360px]"
              style={{
                transform: prefersReducedMotion ? undefined : "translateZ(48px)",
              }}
            >
              <span className="h-1 w-20 rounded-full bg-[var(--color-accent-2)] opacity-85" />
            </div>
          </div>
        </div>

        <h2 className="display-head mx-auto max-w-xl text-3xl text-[var(--color-ink)] sm:text-4xl">
          Ready to leave tab chaos behind?
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--color-muted)] sm:text-base">
          Keep every find in one calm, searchable cotton stack stored locally in
          your browser.
        </p>

        <div className="mt-7 flex justify-center">
          <LinkButton
            href="/cart"
            variant="ink"
            size="lg"
            pill
            rightIcon="arrow-up-right"
          >
            Open OneCart
          </LinkButton>
        </div>
      </Surface>

      {/* Oversized architectural wordmark straddling into clean paper footer */}
      <div className="mt-10 flex flex-col items-center text-center">
        <p
          aria-hidden="true"
          className="display-head select-none text-[clamp(3.25rem,12vw,9rem)] leading-[0.86] tracking-[-0.04em] text-[var(--color-ink)]"
        >
          OneCart
        </p>

        <div className="mt-6 flex w-full flex-col items-center justify-between gap-4 border-t border-[var(--color-rule)] pt-6 sm:flex-row">
          <p className="text-xs text-[var(--color-muted)]">
            Every store, one local cart.
          </p>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center gap-2"
          >
            <LinkButton
              href="/#how-it-works"
              variant="soft"
              size="sm"
              pill
            >
              How it works
            </LinkButton>
            <LinkButton href="/cart" variant="soft" size="sm" pill>
              Your Cart
            </LinkButton>
            <Button
              type="button"
              variant="soft"
              size="sm"
              pill
              onClick={onOpenShareHelp}
            >
              How to share
            </Button>
          </nav>

          <p className="text-xs text-[var(--color-muted)]">
            Stored locally in your browser
          </p>
        </div>
      </div>
    </footer>
  );
}

function RisingTrayCard({
  slab,
  index,
  progress,
  reducedMotion,
}: {
  slab: TraySlab;
  index: number;
  progress: ReturnType<typeof useTransform<number, number>>;
  reducedMotion: boolean;
}): JSX.Element {
  const y = useTransform(progress, [0, 1], [10, slab.targetY]);
  const x = useTransform(progress, [0, 1], [slab.offsetX * 0.45, slab.offsetX]);
  const rotateZ = useTransform(
    progress,
    [0, 1],
    [slab.restRotateZ * 0.35, slab.restRotateZ]
  );

  return (
    <motion.div
      style={{
        x: reducedMotion ? slab.offsetX : x,
        y: reducedMotion ? slab.targetY * 0.7 : y,
        rotateZ: reducedMotion ? slab.restRotateZ : rotateZ,
        z: reducedMotion ? 0 : slab.zDepth,
        zIndex: 10 + index,
        transformStyle: reducedMotion ? "flat" : "preserve-3d",
      }}
      className="card-3d-slab absolute bottom-5 h-[108px] w-[88px] overflow-hidden rounded-[var(--radius-card)] p-1.5 sm:h-[118px] sm:w-[96px]"
    >
      <ShowcaseCardArt variant={slab.variant} className="h-full w-full" />
    </motion.div>
  );
}
