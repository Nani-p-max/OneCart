"use client";

import { motion, useReducedMotion } from "framer-motion";
import { type JSX, useState } from "react";
import { LinkButton, Pill } from "@/components/ui";

interface CuratedFind {
  id: string;
  title: string;
  oneLiner: string;
  storeName: string;
  price: string;
  image: string;
  tissueTint: string;
}

const CURATED_FINDS: readonly CuratedFind[] = [
  {
    id: "runner-low-suede",
    title: "Runner Low Suede",
    oneLiner: "The pair you will wear every day",
    storeName: "Myntra",
    price: "₹6,499",
    image: "/products/sneaker.jpg",
    tissueTint: "var(--color-tint-coral)",
  },
  {
    id: "steel-chronograph",
    title: "Steel Chronograph",
    oneLiner: "The piece that finishes the wrist",
    storeName: "Amazon",
    price: "₹14,990",
    image: "/products/watch.jpg",
    tissueTint: "var(--color-tint-apricot)",
  },
  {
    id: "acetate-sun-frames",
    title: "Acetate Sun Frames",
    oneLiner: "The pair you reach for every morning",
    storeName: "Zara",
    price: "₹3,590",
    image: "/products/sunglasses.jpg",
    tissueTint: "var(--color-tint-sky)",
  },
  {
    id: "velvet-accent-chair",
    title: "Velvet Accent Chair",
    oneLiner: "The seat that makes the room",
    storeName: "Flipkart",
    price: "₹18,490",
    image: "/products/chair.jpg",
    tissueTint: "var(--color-tint-sage)",
  },
];

const LID_SPRING = { stiffness: 300, damping: 28 } as const;

function GalleryKeepsakeBox({
  find,
  index,
  shouldReduceMotion,
}: {
  find: CuratedFind;
  index: number;
  shouldReduceMotion: boolean | null;
}): JSX.Element {
  const [isHovered, setIsHovered] = useState(false);
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);
  const [isFocusedWithin, setIsFocusedWithin] = useState(false);

  const isOpen = isPinnedOpen || isHovered || isFocusedWithin;

  return (
    <motion.div
      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : {
              duration: 0.32,
              delay: index * 0.05,
              ease: [0.22, 1, 0.36, 1],
            }
      }
      style={{ perspective: "1100px" }}
      className="min-w-0"
    >
      <div
        role="button"
        tabIndex={0}
        aria-expanded={isOpen}
        aria-label={`${find.title}. ${find.oneLiner}`}
        onClick={() => setIsPinnedOpen((prev) => !prev)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setIsPinnedOpen((prev) => !prev);
          }
        }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsFocusedWithin(true)}
        onBlur={() => setIsFocusedWithin(false)}
        style={
          shouldReduceMotion ? undefined : { transformStyle: "preserve-3d" }
        }
        className="bernice-box-shell relative flex h-full min-h-[330px] cursor-pointer flex-col justify-between rounded-[var(--radius-card)] p-3 text-left"
      >
        {/* Recessed pastel tissue-lined carton interior */}
        <div
          className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-[var(--radius-input)] p-3"
          style={{
            backgroundColor: find.tissueTint,
            boxShadow: "var(--shadow-box-inset)",
            transformStyle: shouldReduceMotion ? undefined : "preserve-3d",
          }}
        >
          <motion.div
            animate={
              shouldReduceMotion
                ? { opacity: 1 }
                : {
                    z: isOpen ? 24 : 4,
                    y: isOpen ? -2 : 0,
                    scale: isOpen ? 1.02 : 1,
                  }
            }
            transition={shouldReduceMotion ? { duration: 0 } : LID_SPRING}
            style={{
              transformStyle: shouldReduceMotion ? undefined : "preserve-3d",
              zIndex: isOpen ? 20 : 1,
            }}
            className="relative flex flex-1 flex-col justify-between gap-3"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={find.image}
              alt={find.title}
              className="aspect-[4/3] w-full rounded-[var(--radius-input)] object-cover shadow-[var(--cast-stock)]"
            />

            <div className="flex flex-col gap-1.5 rounded-[var(--radius-input)] bg-[var(--color-cotton)] px-3 py-2.5 shadow-[var(--edge-stock),var(--cast-stock)]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[var(--color-print)]">
                  {find.title}
                </span>
                <span className="fig-mono text-xs font-medium text-[var(--color-ink-2)]">
                  {find.price}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--color-muted)]">
                {find.oneLiner}
              </p>
            </div>
          </motion.div>
        </div>

        {/* Top-hinged Bernice lid */}
        <motion.div
          animate={
            shouldReduceMotion
              ? {
                  opacity: isOpen ? 0 : 1,
                  y: isOpen ? -10 : 0,
                }
              : {
                  rotateX: isOpen ? -85 : 0,
                  y: isOpen ? -18 : 0,
                  opacity: isOpen ? 0 : 1,
                }
          }
          transition={shouldReduceMotion ? { duration: 0 } : LID_SPRING}
          style={{
            transformOrigin: "50% 0%",
            transformStyle: shouldReduceMotion ? undefined : "preserve-3d",
            backgroundColor: "var(--color-box-lid)",
            backgroundImage: "var(--tex-cotton)",
            boxShadow: "var(--edge-stock), var(--cast-stock)",
            pointerEvents: isOpen ? "none" : "auto",
          }}
          className="absolute inset-x-3 top-3 bottom-7 z-10 flex flex-col justify-between rounded-[var(--radius-input)] p-4"
        >
          <div className="flex flex-col gap-3">
            <div
              aria-hidden="true"
              className="h-px w-full bg-[var(--color-hairline-strong)] opacity-45"
            />
            <div className="flex items-center justify-between gap-2">
              <Pill variant="outline" size="sm">
                {find.storeName}
              </Pill>
              <span className="fig-mono text-xs text-[var(--color-muted)]">
                {find.price}
              </span>
            </div>
          </div>

          <div className="my-auto flex flex-col gap-2 py-2">
            <h3 className="text-lg font-medium leading-snug text-[var(--color-print)]">
              {find.title}
            </h3>
            <p className="text-sm leading-relaxed text-[var(--color-muted)]">
              {find.oneLiner}
            </p>
          </div>

          <span className="text-xs font-medium text-[var(--color-ink-2)]">
            {find.storeName}
          </span>

          {/* Coral ribbon pull-tab */}
          <div
            aria-hidden="true"
            className="absolute -bottom-3.5 left-1/2 flex h-4 w-12 -translate-x-1/2 items-center justify-center rounded-b-[var(--radius-input)] shadow-[var(--cast-stock)]"
            style={{ backgroundColor: "var(--color-box-ribbon)" }}
          >
            <span className="h-0.5 w-5 rounded-full bg-[var(--color-cotton)] opacity-80" />
          </div>
        </motion.div>

        {/* Bottom carton lip */}
        <div className="mt-2 flex items-center justify-between px-1">
          <span className="text-xs font-medium text-[var(--color-muted)]">
            {find.storeName}
          </span>
          <span className="text-xs font-medium text-[var(--color-ink-2)]">
            {isOpen ? "Close box" : "Open box"}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

export function LandingBoxGallery(): JSX.Element {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div className="mx-auto w-full max-w-[1200px] px-6 pt-28 pb-16 sm:pt-32 md:px-10">
      <div className="flex flex-col items-center gap-10 rounded-3xl border border-[var(--color-rule)] bg-[var(--color-paper)] p-8 shadow-[var(--cast-stock)] sm:p-12">
        <div className="flex max-w-[680px] flex-col items-center gap-4 text-center">
          <h2 className="display-head text-3xl leading-[1.08] text-[var(--color-print)] sm:text-4xl md:text-5xl">
            Everything you want, boxed like it matters
          </h2>
        </div>

        <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {CURATED_FINDS.map((find, index) => (
            <GalleryKeepsakeBox
              key={find.id}
              find={find}
              index={index}
              shouldReduceMotion={shouldReduceMotion}
            />
          ))}
        </div>

        <div className="pt-2">
          <LinkButton
            href="/cart"
            variant="ink"
            size="lg"
            pill
            rightIcon="arrow-up-right"
          >
            Open your full cart
          </LinkButton>
        </div>
      </div>
    </div>
  );
}
