"use client";

import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { ArrowUpRight, SlidersHorizontal } from "lucide-react";
import type { MouseEvent } from "react";
import { formatPrice, formatRelativeAge } from "@/lib/format";
import type { CartItem, ItemCategory } from "@/lib/types";
import { isSafeHttpUrl } from "@/lib/url";
import { ProductThumbnail } from "./ProductThumbnail";
import { StoreBadge } from "./StoreBadge";

const TILT_SPRING = { stiffness: 240, damping: 24 } as const;

const TINT_BY_INDEX = [
  "var(--color-tint-sky)",
  "var(--color-tint-apricot)",
  "var(--color-tint-coral)",
  "var(--color-tint-sage)",
] as const;

function getStageTint(category: ItemCategory | undefined, index: number): string {
  switch (category) {
    case "clothing":
      return "var(--color-tint-sky)";
    case "footwear":
    case "beauty":
      return "var(--color-tint-coral)";
    case "home":
    case "accessories":
      return "var(--color-tint-apricot)";
    case "electronics":
      return "var(--color-tint-sage)";
    default:
      return TINT_BY_INDEX[index % TINT_BY_INDEX.length];
  }
}

export function ProductCard3D({
  item,
  index,
  onInspect,
}: {
  item: CartItem;
  index: number;
  onInspect: (item: CartItem) => void;
}) {
  const shouldReduceMotion = useReducedMotion();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const sheenX = useMotionValue(50);
  const sheenY = useMotionValue(30);

  const rotateX = useSpring(rawX, TILT_SPRING);
  const rotateY = useSpring(rawY, TILT_SPRING);

  const sheenBackground = useMotionTemplate`radial-gradient(240px circle at ${sheenX}% ${sheenY}%, oklch(var(--lit) / 0.55), transparent 70%)`;

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;

    rawY.set((px - 0.5) * 9);
    rawX.set((0.5 - py) * 9);
    sheenX.set(px * 100);
    sheenY.set(py * 100);
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
    sheenX.set(50);
    sheenY.set(30);
  };

  const safeHref = isSafeHttpUrl(item.canonicalUrl)
    ? item.canonicalUrl
    : isSafeHttpUrl(item.rawUrl)
      ? item.rawUrl
      : undefined;

  const staggerDelay = shouldReduceMotion ? 0 : Math.min(index, 6) * 0.04;
  const stageTint = getStageTint(item.category, index);

  return (
    <motion.article
      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : {
              duration: 0.28,
              delay: staggerDelay,
              ease: [0.22, 1, 0.36, 1],
            }
      }
      style={{ perspective: 1000 }}
      className="min-w-0"
    >
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={
          shouldReduceMotion
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
              }
        }
        className="card-3d-slab relative flex h-full flex-col justify-between rounded-[var(--radius-card)] p-4"
      >
        {/* Daylight sheen layer */}
        {!shouldReduceMotion && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[var(--radius-card)] opacity-60"
            style={{ background: sheenBackground }}
          />
        )}

        {/* Top cotton editorial half: badge, title, metadata, price & quick actions */}
        <div
          className="relative flex flex-col gap-3"
          style={
            shouldReduceMotion ? undefined : { transform: "translateZ(10px)" }
          }
        >
          <div className="flex items-center justify-between gap-2">
            <StoreBadge storeId={item.storeId} storeName={item.storeName} />
            <span className="fig-mono text-xs text-[var(--color-muted)]">
              {formatRelativeAge(item.createdAt)}
            </span>
          </div>

          <div>
            <h3 className="line-clamp-2 text-[15px] font-medium leading-snug text-[var(--color-print)]">
              {item.title}
            </h3>

            {(item.size || item.color || item.brand) && (
              <div className="mt-2 flex flex-wrap gap-1 text-xs text-[var(--color-muted)]">
                {item.brand && (
                  <span className="rounded-[4px] bg-[var(--color-paper-2)] px-2 py-1">
                    {item.brand}
                  </span>
                )}
                {item.size && (
                  <span className="rounded-[4px] bg-[var(--color-paper-2)] px-2 py-1">
                    Size {item.size}
                  </span>
                )}
                {item.color && (
                  <span className="rounded-[4px] bg-[var(--color-paper-2)] px-2 py-1">
                    {item.color}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="fig-mono text-base font-medium text-[var(--color-print)]">
              {formatPrice(item.priceAmount, item.currency)}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onInspect(item)}
                aria-label={`Edit details for ${item.title}`}
                className="btn-letterpress inline-flex min-h-[36px] items-center justify-center px-3 text-xs"
              >
                <SlidersHorizontal size={14} strokeWidth={1.5} />
              </button>

              {safeHref && (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ink inline-flex min-h-[36px] items-center gap-1 px-3 text-xs"
                >
                  <span>Open</span>
                  <ArrowUpRight size={14} strokeWidth={1.5} />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Bottom-anchored 3D-lifted pastel product visual stage */}
        <div
          className="relative mt-4 overflow-hidden rounded-[var(--radius-input)] p-3"
          style={{
            backgroundColor: stageTint,
            transform: shouldReduceMotion ? undefined : "translateZ(22px)",
          }}
        >
          {/* Radial sunburst hairline */}
          <svg
            viewBox="0 0 200 150"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-75"
          >
            <g stroke="var(--color-hairline)" strokeWidth="1" fill="none">
              <circle cx="100" cy="75" r="34" />
              <circle cx="100" cy="75" r="58" />
              <line x1="100" y1="0" x2="100" y2="150" />
              <line x1="0" y1="75" x2="200" y2="75" />
              <line x1="25" y1="15" x2="175" y2="135" />
              <line x1="175" y1="15" x2="25" y2="135" />
            </g>
          </svg>

          <div
            className="relative"
            style={
              shouldReduceMotion ? undefined : { transform: "translateZ(8px)" }
            }
          >
            <ProductThumbnail
              imageUrl={item.imageUrl}
              title={item.title}
              storeName={item.storeName}
              category={item.category}
              className="aspect-[4/3] w-full"
            />
          </div>

          {item.status === "bought" && (
            <span className="stamp-pressed pointer-events-none absolute right-2 top-2 bg-[var(--color-cotton)] px-2 py-1 text-xs">
              Bought
            </span>
          )}
        </div>
      </motion.div>
    </motion.article>
  );
}
