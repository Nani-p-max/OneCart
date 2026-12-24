"use client";

import { useRef, type JSX } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Icon, Pill, Surface, type IconName } from "@/components/ui";

interface NarrativeBeat {
  step: string;
  icon: IconName;
  title: string;
  description: string;
}

const NARRATIVE_BEATS: NarrativeBeat[] = [
  {
    step: "01",
    icon: "share",
    title: "Share from any app",
    description: "Tap Share inside Amazon, Myntra, Flipkart, or Zara.",
  },
  {
    step: "02",
    icon: "sparkles",
    title: "Auto-resolved instantly",
    description: "Title, price, image, and store are captured cleanly.",
  },
  {
    step: "03",
    icon: "search",
    title: "One search, zero tabs",
    description: "Filter by store, status, or price in your local cart.",
  },
];

interface LayeredDeckCard {
  id: string;
  store: string;
  title: string;
  price: string;
  tint: string;
  icon: IconName;
}

const DECK_CARDS: LayeredDeckCard[] = [
  {
    id: "myntra",
    store: "Myntra",
    title: "Linen Overshirt",
    price: "₹2,799",
    tint: "var(--color-tint-coral)",
    icon: "shirt",
  },
  {
    id: "amazon",
    store: "Amazon",
    title: "Studio Headphones",
    price: "₹24,990",
    tint: "var(--color-tint-sky)",
    icon: "laptop",
  },
  {
    id: "flipkart",
    store: "Flipkart",
    title: "Air Zoom Runner",
    price: "₹6,495",
    tint: "var(--color-tint-apricot)",
    icon: "footprints",
  },
];

export function ScrollChoreography3D(): JSX.Element {
  const sectionRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  // 3D vessel tilt & card Z-space separation -> convergence
  const stackRotateX = useTransform(scrollYProgress, [0, 0.5, 1], [16, 4, -8]);
  const stackRotateY = useTransform(scrollYProgress, [0, 0.5, 1], [-18, -4, 12]);

  const card1Z = useTransform(scrollYProgress, [0.1, 0.5, 0.85], [120, 48, 18]);
  const card1Y = useTransform(scrollYProgress, [0.1, 0.5, 0.85], [-44, -12, 0]);

  const card2Z = useTransform(scrollYProgress, [0.1, 0.5, 0.85], [72, 28, 10]);
  const card2X = useTransform(scrollYProgress, [0.1, 0.5, 0.85], [36, 12, 0]);

  const card3Z = useTransform(scrollYProgress, [0.1, 0.5, 0.85], [32, 12, 4]);
  const card3X = useTransform(scrollYProgress, [0.1, 0.5, 0.85], [-36, -12, 0]);

  return (
    <section
      id="how-it-works"
      ref={sectionRef}
      aria-labelledby="how-it-works-heading"
      className="relative mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28"
    >
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
        {/* Left column: 3 crisp beats */}
        <div className="lg:col-span-6">
          <Pill variant="coral" size="sm" icon="layers">
            How it works
          </Pill>
          <h2
            id="how-it-works-heading"
            className="display-head mt-4 text-3xl leading-[1.08] text-[var(--color-ink)] sm:text-4xl"
          >
            From any store link to one calm stack.
          </h2>

          <ol className="mt-8 space-y-4">
            {NARRATIVE_BEATS.map((beat) => (
              <li key={beat.step}>
                <Surface
                  variant="cotton"
                  rounded="groove"
                  className="flex items-start gap-4 border border-[var(--color-rule)] p-4 sm:p-5"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent-2)]">
                    <Icon name={beat.icon} size="md" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5">
                      <Pill variant="muted" size="sm">
                        {beat.step}
                      </Pill>
                      <h3 className="text-base font-semibold text-[var(--color-ink)]">
                        {beat.title}
                      </h3>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--color-muted)]">
                      {beat.description}
                    </p>
                  </div>
                </Surface>
              </li>
            ))}
          </ol>
        </div>

        {/* Right column: Scroll-linked 3D layered card/vessel stack */}
        <div className="lg:col-span-6">
          <div
            className="relative mx-auto flex h-[360px] max-w-md items-center justify-center sm:h-[420px]"
            style={{ perspective: "1200px" }}
          >
            <motion.div
              className="relative flex h-[280px] w-[280px] items-center justify-center sm:h-[310px] sm:w-[320px]"
              style={{
                transformStyle: "preserve-3d",
                rotateX: prefersReducedMotion ? 6 : stackRotateX,
                rotateY: prefersReducedMotion ? -8 : stackRotateY,
              }}
            >
              {/* Recessed OneCart Vessel Base */}
              <Surface
                variant="slab"
                rounded="3xl"
                className="depth-frame-3d absolute inset-0 flex flex-col justify-between border border-[var(--color-rule)] p-5"
                style={{ transform: "translateZ(-24px)" }}
              >
                <div className="flex items-center justify-between">
                  <span className="h-2 w-16 rounded-full bg-[var(--color-accent-2)]" />
                  <Pill variant="muted" size="sm" icon="shopping-bag">
                    OneCart Vessel
                  </Pill>
                </div>
                <div className="press-groove h-36 w-full rounded-2xl" />
                <div className="flex items-center justify-between text-xs text-[var(--color-muted)]">
                  <span>Local IndexedDB</span>
                  <span className="fig-mono font-semibold text-[var(--color-ink)]">
                    3 items
                  </span>
                </div>
              </Surface>

              {/* Card 3 (Back layer) */}
              <motion.div
                className="cotton-stock absolute w-[220px] rounded-2xl border border-[var(--color-rule)] p-3.5 sm:w-[240px]"
                style={{
                  backgroundColor: DECK_CARDS[2].tint,
                  z: prefersReducedMotion ? 10 : card3Z,
                  x: prefersReducedMotion ? -14 : card3X,
                  y: 26,
                  rotateZ: -4,
                }}
              >
                <DeckCardInner card={DECK_CARDS[2]} />
              </motion.div>

              {/* Card 2 (Middle layer) */}
              <motion.div
                className="cotton-stock absolute w-[220px] rounded-2xl border border-[var(--color-rule)] p-3.5 sm:w-[240px]"
                style={{
                  backgroundColor: DECK_CARDS[1].tint,
                  z: prefersReducedMotion ? 24 : card2Z,
                  x: prefersReducedMotion ? 14 : card2X,
                  y: 6,
                  rotateZ: 3,
                }}
              >
                <DeckCardInner card={DECK_CARDS[1]} />
              </motion.div>

              {/* Card 1 (Front hero layer) */}
              <motion.div
                className="card-3d-slab absolute w-[228px] rounded-2xl border border-[var(--color-rule)] p-4 sm:w-[248px]"
                style={{
                  backgroundColor: DECK_CARDS[0].tint,
                  z: prefersReducedMotion ? 42 : card1Z,
                  y: prefersReducedMotion ? -12 : card1Y,
                  rotateZ: -1.5,
                }}
              >
                <DeckCardInner card={DECK_CARDS[0]} />
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

function DeckCardInner({ card }: { card: LayeredDeckCard }): JSX.Element {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <Pill variant="cotton" size="sm">
          {card.store}
        </Pill>
        <p className="mt-2 truncate text-sm font-semibold text-[var(--color-ink)]">
          {card.title}
        </p>
        <p className="fig-mono mt-0.5 text-sm font-semibold text-[var(--color-ink)]">
          {card.price}
        </p>
      </div>
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--color-cotton)] text-[var(--color-ink)] shadow-sm">
        <Icon name={card.icon} size="md" />
      </div>
    </div>
  );
}
