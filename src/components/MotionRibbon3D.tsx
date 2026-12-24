"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { type JSX, useRef } from "react";

export interface MotionRibbon3DProps {
  activeStoreCount: number;
  itemCount: number;
}

const STORE_WORDMARKS = [
  "Amazon",
  "Myntra",
  "Flipkart",
  "Zara",
  "Ajio",
  "Nykaa",
  "H&M",
  "Shopify",
] as const;

export function MotionRibbon3D({
  activeStoreCount,
  itemCount,
}: MotionRibbon3DProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  const leftRotateZ = useTransform(scrollYProgress, [0, 1], [-12, -4]);
  const leftRotateY = useTransform(scrollYProgress, [0, 1], [-14, 6]);
  const centerRotateX = useTransform(scrollYProgress, [0, 0.55], [14, 0]);
  const centerY = useTransform(scrollYProgress, [0, 1], [12, -10]);
  const rightRotateZ = useTransform(scrollYProgress, [0, 1], [12, 4]);
  const rightRotateY = useTransform(scrollYProgress, [0, 1], [14, -6]);

  const storeLabel = activeStoreCount === 1 ? "store" : "stores";
  const itemLabel = itemCount === 1 ? "item" : "items";

  return (
    <section
      ref={containerRef}
      aria-label="Store convergence overview"
      style={{
        backgroundImage:
          "linear-gradient(180deg, var(--color-hero-bottom) 0%, var(--color-paper) 100%)",
      }}
      className="w-full py-10"
    >
      <div className="mx-auto flex max-w-[1200px] flex-col items-center gap-6 px-4">
        {/* Scroll-linked 3D rotating mini-card triad */}
        <div
          style={{ perspective: 960 }}
          className="flex items-center justify-center gap-3 py-2"
        >
          <motion.div
            aria-hidden="true"
            style={
              shouldReduceMotion
                ? { transform: "rotate(-6deg)" }
                : {
                    rotateZ: leftRotateZ,
                    rotateY: leftRotateY,
                    transformStyle: "preserve-3d",
                  }
            }
            className="card-3d-slab flex h-12 w-10 flex-col justify-between rounded-[var(--radius-card)] p-1.5"
          >
            <span
              className="block h-5 w-full rounded-[4px]"
              style={{ backgroundColor: "var(--color-tint-sky)" }}
            />
            <span
              className="block h-1.5 w-5 rounded-full"
              style={{ backgroundColor: "var(--color-rule-2)" }}
            />
          </motion.div>

          <motion.div
            aria-hidden="true"
            style={
              shouldReduceMotion
                ? undefined
                : {
                    rotateX: centerRotateX,
                    y: centerY,
                    transformStyle: "preserve-3d",
                  }
            }
            className="card-3d-slab flex h-14 w-12 flex-col justify-between rounded-[var(--radius-card)] p-1.5"
          >
            <span
              className="block h-7 w-full rounded-[4px]"
              style={{ backgroundColor: "var(--color-tint-coral)" }}
            />
            <span
              className="block h-1.5 w-6 rounded-full"
              style={{ backgroundColor: "var(--color-ink)" }}
            />
          </motion.div>

          <motion.div
            aria-hidden="true"
            style={
              shouldReduceMotion
                ? { transform: "rotate(6deg)" }
                : {
                    rotateZ: rightRotateZ,
                    rotateY: rightRotateY,
                    transformStyle: "preserve-3d",
                  }
            }
            className="card-3d-slab flex h-12 w-10 flex-col justify-between rounded-[var(--radius-card)] p-1.5"
          >
            <span
              className="block h-5 w-full rounded-[4px]"
              style={{ backgroundColor: "var(--color-tint-apricot)" }}
            />
            <span
              className="block h-1.5 w-5 rounded-full"
              style={{ backgroundColor: "var(--color-rule-2)" }}
            />
          </motion.div>
        </div>

        {/* Edge-faded monochrome store wordmark row */}
        <div
          style={{
            maskImage:
              "linear-gradient(90deg, transparent 0%, var(--color-ink) 12%, var(--color-ink) 88%, transparent 100%)",
            WebkitMaskImage:
              "linear-gradient(90deg, transparent 0%, var(--color-ink) 12%, var(--color-ink) 88%, transparent 100%)",
          }}
          className="flex w-full max-w-[820px] flex-wrap items-center justify-center gap-x-7 gap-y-2 px-6 py-1"
        >
          {STORE_WORDMARKS.map((name) => (
            <span
              key={name}
              className="text-xs font-medium tracking-tight text-[var(--color-muted)] opacity-80"
            >
              {name}
            </span>
          ))}
        </div>

        {/* Quiet fig-mono live count */}
        <div className="fig-mono flex items-center gap-3 text-xs text-[var(--color-muted)]">
          <span>
            {activeStoreCount} {storeLabel}
          </span>
          <span
            aria-hidden="true"
            className="h-3 w-px bg-[var(--color-rule-2)]"
          />
          <span>
            {itemCount} {itemLabel}
          </span>
        </div>
      </div>
    </section>
  );
}
