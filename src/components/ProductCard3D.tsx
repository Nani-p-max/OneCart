"use client";

import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { ArrowUpRight, SlidersHorizontal } from "lucide-react";
import type { MouseEvent } from "react";
import { formatPrice, formatRelativeAge } from "@/lib/format";
import type { CartItem } from "@/lib/types";
import { isSafeHttpUrl } from "@/lib/url";
import { ProductThumbnail } from "./ProductThumbnail";
import { StoreBadge } from "./StoreBadge";

export function ProductCard3D({
  item,
  index,
  onInspect,
}: {
  item: CartItem;
  index: number;
  onInspect: (item: CartItem) => void;
}) {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const sheenX = useMotionValue(50);
  const sheenY = useMotionValue(30);

  const rotateX = useSpring(rawX, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(rawY, { stiffness: 260, damping: 24 });

  const sheenBackground = useMotionTemplate`radial-gradient(240px circle at ${sheenX}% ${sheenY}%, oklch(var(--lit) / 0.55), transparent 70%)`;

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;

    rawY.set((px - 0.5) * 10);
    rawX.set((0.5 - py) * 10);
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

  const staggerDelay = Math.min(index, 6) * 0.04;

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.28,
        delay: staggerDelay,
        ease: [0.22, 1, 0.36, 1],
      }}
      style={{ perspective: 1000 }}
      className="min-w-0"
    >
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: "preserve-3d",
        }}
        className="cotton-stock relative flex h-full flex-col justify-between rounded-[var(--radius-card)] p-4"
      >
        {/* Daylight sheen layer */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[var(--radius-card)] opacity-60"
          style={{ background: sheenBackground }}
        />

        {/* Top row: store badge & age */}
        <div
          className="relative flex items-center justify-between gap-2"
          style={{ transform: "translateZ(10px)" }}
        >
          <StoreBadge storeId={item.storeId} storeName={item.storeName} />
          <span className="fig-mono text-xs text-[var(--color-muted)]">
            {formatRelativeAge(item.createdAt)}
          </span>
        </div>

        {/* Image frame lifted in Z-space */}
        <div
          className="relative mt-3"
          style={{ transform: "translateZ(18px)" }}
        >
          <ProductThumbnail
            imageUrl={item.imageUrl}
            title={item.title}
            storeName={item.storeName}
            category={item.category}
            className="aspect-[4/3] w-full"
          />

          {item.status === "bought" && (
            <span className="stamp-pressed pointer-events-none absolute right-2.5 top-2.5 bg-[var(--color-cotton)] px-2 py-0.5 text-xs">
              Bought
            </span>
          )}
        </div>

        {/* Title + variant metadata */}
        <div
          className="relative mt-3 flex-1"
          style={{ transform: "translateZ(12px)" }}
        >
          <h3 className="line-clamp-2 text-[15px] font-medium leading-snug text-[var(--color-print)]">
            {item.title}
          </h3>

          {(item.size || item.color || item.brand) && (
            <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs text-[var(--color-muted)]">
              {item.brand && (
                <span className="rounded-[4px] bg-[var(--color-paper-2)] px-1.5 py-0.5">
                  {item.brand}
                </span>
              )}
              {item.size && (
                <span className="rounded-[4px] bg-[var(--color-paper-2)] px-1.5 py-0.5">
                  Size {item.size}
                </span>
              )}
              {item.color && (
                <span className="rounded-[4px] bg-[var(--color-paper-2)] px-1.5 py-0.5">
                  {item.color}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Price + actions */}
        <div
          className="relative mt-4 flex items-center justify-between gap-2 border-t border-[var(--color-rule)] pt-3"
          style={{ transform: "translateZ(14px)" }}
        >
          <span className="fig-mono text-base font-medium text-[var(--color-print)]">
            {formatPrice(item.priceAmount, item.currency)}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onInspect(item)}
              aria-label={`Edit details for ${item.title}`}
              className="btn-letterpress inline-flex min-h-[34px] items-center justify-center px-2.5 text-xs"
            >
              <SlidersHorizontal size={14} strokeWidth={1.5} />
            </button>

            {safeHref && (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ink inline-flex min-h-[34px] items-center gap-1 px-3 text-xs"
              >
                <span>Open</span>
                <ArrowUpRight size={14} strokeWidth={1.5} />
              </a>
            )}
          </div>
        </div>
      </motion.div>
    </motion.article>
  );
}
