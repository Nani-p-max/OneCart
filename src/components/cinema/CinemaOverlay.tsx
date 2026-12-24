"use client";

import type { JSX } from "react";
import { motion, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { Icon, LinkButton, Pill } from "@/components/ui";
import { LandingBoxGallery } from "@/components/boxes/LandingBoxGallery";
import { CinemaFooter } from "./CinemaFooter";

export interface CinemaOverlayProps {
  progress: MotionValue<number>;
  activeAct: number;
  onOpenShareHelp: () => void;
}

export function CinemaOverlay({
  progress,
  activeAct,
  onOpenShareHelp,
}: CinemaOverlayProps): JSX.Element {
  const prefersReducedMotion = useReducedMotion();

  const act1Opacity = useTransform(progress, [0, 0.14, 0.2], [1, 1, 0.25]);
  const act1Y = useTransform(progress, [0, 0.2], [0, -28]);

  const act2Opacity = useTransform(progress, [0.14, 0.22, 0.34, 0.4], [0.2, 1, 1, 0.2]);
  const act2Y = useTransform(progress, [0.14, 0.27, 0.4], [24, 0, -24]);

  const act3Opacity = useTransform(progress, [0.32, 0.4, 0.52, 0.58], [0.2, 1, 1, 0.2]);
  const act3Y = useTransform(progress, [0.32, 0.45, 0.58], [24, 0, -24]);

  const act5Opacity = useTransform(progress, [0.7, 0.77, 0.86, 0.92], [0.2, 1, 1, 0.2]);
  const act5Y = useTransform(progress, [0.7, 0.81, 0.92], [24, 0, -24]);

  return (
    <div
      className="pointer-events-none relative z-10 w-full"
      data-active-act={activeAct}
    >
      {/* Act 1: Hero */}
      <section
        aria-label="Opening"
        className="relative flex h-screen flex-col justify-end pb-12 pt-28 sm:pb-16 sm:pt-32"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[var(--color-cinema-void)] via-[var(--color-cinema-void)]/70 to-transparent"
        />
        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-8 px-5 sm:flex-row sm:items-end sm:px-8">
          <motion.div
            style={
              prefersReducedMotion
                ? undefined
                : { opacity: act1Opacity, y: act1Y }
            }
            className="max-w-xl"
          >
            <h1 className="display-head text-4xl leading-[1.04] text-[var(--color-cinema-ink)] sm:text-5xl lg:text-6xl">
              Good taste deserves better than forty open tabs
            </h1>
            <div className="pointer-events-auto mt-7">
              <LinkButton
                href="/cart"
                variant="cinema"
                size="lg"
                pill
                rightIcon="arrow-up-right"
              >
                Open your cart
              </LinkButton>
            </div>
          </motion.div>

          <motion.div
            style={prefersReducedMotion ? undefined : { opacity: act1Opacity }}
            className="flex items-center gap-2.5 text-sm font-medium text-[var(--color-cinema-muted)]"
          >
            <span>Scroll to step inside</span>
            <Icon name="arrow-down" size="sm" />
          </motion.div>
        </div>
      </section>

      {/* Act 2: Twilight Reflection */}
      <section
        aria-label="Memory"
        className="mx-auto flex h-screen max-w-6xl items-center px-5 pb-16 pt-28 sm:px-8 sm:pt-32"
      >
        <motion.div
          style={
            prefersReducedMotion
              ? undefined
              : { opacity: act2Opacity, y: act2Y }
          }
          className="max-w-lg"
        >
          <h2 className="display-head text-3xl leading-[1.08] text-[var(--color-cinema-ink)] sm:text-4xl lg:text-5xl">
            You spot it once. You remember it all week
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[var(--color-cinema-muted)] sm:text-lg">
            Never let a great find slip back into the noise
          </p>
        </motion.div>
      </section>

      {/* Act 3: Stepping Stones */}
      <section
        aria-label="Focus"
        className="mx-auto flex h-screen max-w-6xl items-end justify-end px-5 pb-28 pt-28 sm:px-8 sm:pb-36 sm:pt-32"
      >
        <motion.div
          style={
            prefersReducedMotion
              ? undefined
              : { opacity: act3Opacity, y: act3Y }
          }
          className="max-w-lg text-left sm:text-right"
        >
          <h2 className="display-head text-3xl leading-[1.08] text-[var(--color-cinema-ink)] sm:text-4xl lg:text-5xl">
            Every store wants your attention
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[var(--color-cinema-muted)] sm:text-lg">
            You only need one place to decide
          </p>
        </motion.div>
      </section>

      {/* Act 4: Bernice Keepsake Boxes */}
      <section
        id="act-boxes"
        aria-label="Keepsake boxes"
        className="pointer-events-auto relative mx-auto flex min-h-screen max-w-6xl items-center px-5 pb-28 pt-32 sm:px-8 sm:pb-36 sm:pt-40"
      >
        <LandingBoxGallery />
      </section>

      {/* Act 5: Golden Hour Open-Box Crown */}
      <section
        aria-label="Perspective"
        className="mx-auto flex h-screen max-w-6xl flex-col justify-between px-5 pb-16 pt-28 sm:px-8 sm:pb-24 sm:pt-32"
      >
        <motion.div
          style={
            prefersReducedMotion
              ? undefined
              : { opacity: act5Opacity, y: act5Y }
          }
          className="max-w-lg"
        >
          <h2 className="display-head text-3xl leading-[1.08] text-[var(--color-cinema-ink)] sm:text-4xl lg:text-5xl">
            Sleep on it. Compare it. Buy it when you are ready
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[var(--color-cinema-muted)] sm:text-lg">
            Your taste, on your timeline
          </p>
        </motion.div>

        <div className="flex justify-start sm:justify-end">
          <Pill variant="cinema" size="md" icon="rotate-cw">
            Drag to inspect
          </Pill>
        </div>
      </section>

      {/* Act 6: Finale & Floating Dark Footer */}
      <section
        aria-label="Finale"
        className="relative flex min-h-screen flex-col justify-end pb-12 pt-28 sm:pb-16 sm:pt-32"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-[var(--color-cinema-void)] via-[var(--color-cinema-void)]/80 to-transparent"
        />
        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-16 px-5 sm:px-8">
          <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
            <h2 className="display-head text-3xl leading-[1.06] text-[var(--color-cinema-ink)] sm:text-5xl">
              Stop hunting for what you already found
            </h2>
            <div className="pointer-events-auto mt-7">
              <LinkButton
                href="/cart"
                variant="cinema"
                size="lg"
                pill
                rightIcon="arrow-up-right"
              >
                Open your cart
              </LinkButton>
            </div>
          </div>

          <div className="pointer-events-auto w-full">
            <CinemaFooter onOpenShareHelp={onOpenShareHelp} />
          </div>
        </div>
      </section>
    </div>
  );
}
