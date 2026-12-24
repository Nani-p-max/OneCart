"use client";

import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { useMemo, useState, type JSX, type MouseEvent } from "react";
import { ShowcaseCardArt, type ShowcaseVariant } from "@/components/ShowcaseCardArt";
import { Button, LinkButton, Pill } from "@/components/ui";
import { formatPrice } from "@/lib/format";

interface ShowcaseProduct {
  id: string;
  storeName: "Myntra" | "Amazon" | "Flipkart" | "Zara";
  dotColor: string;
  category: string;
  title: string;
  priceAmount: number;
  variant: ShowcaseVariant;
}

const SHOWCASE_PRODUCTS: ShowcaseProduct[] = [
  {
    id: "live-myntra-shirt",
    storeName: "Myntra",
    dotColor: "var(--color-accent-2)",
    category: "Clothing",
    title: "Pure Linen Casual Shirt",
    priceAmount: 2799,
    variant: "shirt",
  },
  {
    id: "live-amazon-lamp",
    storeName: "Amazon",
    dotColor: "var(--color-ink)",
    category: "Home",
    title: "Architect Desk Task Lamp",
    priceAmount: 4290,
    variant: "lamp",
  },
  {
    id: "live-flipkart-nb574",
    storeName: "Flipkart",
    dotColor: "var(--color-ink-2)",
    category: "Footwear",
    title: "New Balance 574 Suede",
    priceAmount: 6499,
    variant: "sneaker",
  },
  {
    id: "live-zara-overshirt",
    storeName: "Zara",
    dotColor: "var(--color-ink)",
    category: "Clothing",
    title: "Textured Cotton Overshirt",
    priceAmount: 3590,
    variant: "overshirt",
  },
];

const STORE_FILTERS = ["All", "Myntra", "Amazon", "Flipkart", "Zara"] as const;
type StoreFilter = (typeof STORE_FILTERS)[number];

function ShowcaseTiltCard({
  product,
  reducedMotion,
}: {
  product: ShowcaseProduct;
  reducedMotion: boolean;
}): JSX.Element {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rawPointerX = useMotionValue(50);
  const rawPointerY = useMotionValue(30);

  const rotateX = useSpring(rawX, { stiffness: 240, damping: 24 });
  const rotateY = useSpring(rawY, { stiffness: 240, damping: 24 });
  const pointerX = useSpring(rawPointerX, { stiffness: 200, damping: 26 });
  const pointerY = useSpring(rawPointerY, { stiffness: 200, damping: 26 });

  const sheenBg = useMotionTemplate`radial-gradient(220px circle at ${pointerX}% ${pointerY}%, color-mix(in oklab, var(--color-cotton) 52%, transparent), transparent 72%)`;

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    rawY.set((px - 0.5) * 12);
    rawX.set((0.5 - py) * 9);
    rawPointerX.set(px * 100);
    rawPointerY.set(py * 100);
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
    rawPointerX.set(50);
    rawPointerY.set(30);
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: reducedMotion ? undefined : 1000 }}
      className="h-full"
    >
      <motion.article
        style={{
          rotateX: reducedMotion ? 0 : rotateX,
          rotateY: reducedMotion ? 0 : rotateY,
          transformStyle: reducedMotion ? "flat" : "preserve-3d",
        }}
        whileHover={reducedMotion ? undefined : { y: -4 }}
        transition={{ type: "spring", stiffness: 260, damping: 24 }}
        className="card-3d-slab relative flex h-full flex-col justify-between overflow-hidden rounded-[var(--radius-card)] p-3"
      >
        {!reducedMotion && (
          <motion.div
            aria-hidden="true"
            style={{ backgroundImage: sheenBg }}
            className="pointer-events-none absolute inset-0 z-10 rounded-[var(--radius-card)]"
          />
        )}

        {/* Top metadata */}
        <div
          className="relative z-10 flex flex-col gap-2 pb-3"
          style={{ transform: reducedMotion ? undefined : "translateZ(14px)" }}
        >
          <div className="flex items-center justify-between gap-2">
            <Pill variant="outline" size="sm" dotColor={product.dotColor}>
              {product.storeName}
            </Pill>
            <Pill variant="muted" size="sm">
              {product.category}
            </Pill>
          </div>
          <h3 className="line-clamp-2 text-sm font-medium leading-snug text-[var(--color-print)]">
            {product.title}
          </h3>
          <span className="fig-mono text-sm font-semibold text-[var(--color-ink)]">
            {formatPrice(product.priceAmount, "INR")}
          </span>
        </div>

        {/* Bottom 3D-lifted pastel architectural artwork */}
        <div
          className="relative z-10"
          style={{ transform: reducedMotion ? undefined : "translateZ(22px)" }}
        >
          <ShowcaseCardArt
            variant={product.variant}
            className="h-[196px] w-full"
          />
        </div>
      </motion.article>
    </div>
  );
}

export function LiveShowcase3D(): JSX.Element {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [activeStore, setActiveStore] = useState<StoreFilter>("All");

  const visibleProducts = useMemo(() => {
    if (activeStore === "All") return SHOWCASE_PRODUCTS;
    return SHOWCASE_PRODUCTS.filter((item) => item.storeName === activeStore);
  }, [activeStore]);

  return (
    <section
      id="showcase"
      aria-labelledby="showcase-heading"
      className="mx-auto max-w-[1400px] px-4 py-16 sm:px-8 sm:py-24"
    >
      <div className="mx-auto max-w-2xl text-center">
        <h2
          id="showcase-heading"
          className="display-head text-3xl text-[var(--color-ink)] sm:text-4xl"
        >
          Try the tactile stack
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[var(--color-muted)] sm:text-base">
          Every saved link becomes a weighted cotton card with store provenance,
          clean pricing, and instant filtering.
        </p>

        {/* Store filter pills */}
        <div
          role="group"
          aria-label="Filter showcase by store"
          className="mt-6 flex flex-wrap items-center justify-center gap-2"
        >
          {STORE_FILTERS.map((store) => {
            const active = activeStore === store;
            return (
              <Button
                key={store}
                type="button"
                variant={active ? "ink" : "soft"}
                size="sm"
                pill
                aria-pressed={active}
                onClick={() => setActiveStore(store)}
              >
                {store}
              </Button>
            );
          })}
        </div>
      </div>

      {/* 4 tall editorial 3D cards */}
      <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {visibleProducts.map((product) => (
          <ShowcaseTiltCard
            key={product.id}
            product={product}
            reducedMotion={prefersReducedMotion}
          />
        ))}
      </div>

      <div className="mt-10 flex justify-center">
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
    </section>
  );
}
