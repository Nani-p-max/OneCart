"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import { type JSX, type MouseEvent, useState } from "react";
import { Button, LinkButton, Pill } from "@/components/ui";
import { formatPrice, formatRelativeAge } from "@/lib/format";
import type { CartItem, ItemCategory } from "@/lib/types";
import { isSafeHttpUrl } from "@/lib/url";
import { ProductThumbnail } from "@/components/ProductThumbnail";
import { StoreBadge } from "@/components/StoreBadge";

const TILT_SPRING = { stiffness: 240, damping: 24 } as const;
const LID_SPRING = { stiffness: 260, damping: 25 } as const;

const TINT_BY_INDEX = [
  "var(--color-tint-sky)",
  "var(--color-tint-apricot)",
  "var(--color-tint-coral)",
  "var(--color-tint-sage)",
] as const;

function getTissueTint(category: ItemCategory | undefined, index: number): string {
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

export function BerniceCartBox({
  item,
  index,
  onInspect,
}: {
  item: CartItem;
  index: number;
  onInspect: (item: CartItem) => void;
}): JSX.Element {
  const shouldReduceMotion = useReducedMotion();
  const [isHovered, setIsHovered] = useState(false);
  const [isFocusedWithin, setIsFocusedWithin] = useState(false);
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);

  const isOpen = isPinnedOpen || isHovered || isFocusedWithin;

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const tiltX = useSpring(rawX, TILT_SPRING);
  const tiltY = useSpring(rawY, TILT_SPRING);

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    rawY.set((px - 0.5) * 6);
    rawX.set((0.5 - py) * 6);
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    rawX.set(0);
    rawY.set(0);
  };

  const safeHref = isSafeHttpUrl(item.canonicalUrl)
    ? item.canonicalUrl
    : isSafeHttpUrl(item.rawUrl)
      ? item.rawUrl
      : undefined;

  const staggerDelay = shouldReduceMotion ? 0 : Math.min(index, 6) * 0.04;
  const tissueTint = getTissueTint(item.category, index);

  return (
    <motion.article
      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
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
      style={{ perspective: "1100px" }}
      className="min-w-0"
    >
      <motion.div
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={() => setIsFocusedWithin(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setIsFocusedWithin(false);
          }
        }}
        style={
          shouldReduceMotion
            ? undefined
            : {
                rotateX: tiltX,
                rotateY: tiltY,
                transformStyle: "preserve-3d",
              }
        }
        className="bernice-box-shell relative flex h-full min-h-[348px] flex-col justify-between rounded-[var(--radius-card)] p-3"
      >
        {/* Recessed pastel tissue-lined carton interior */}
        <div
          className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-[var(--radius-input)] p-3"
          style={{
            backgroundColor: tissueTint,
            boxShadow:
              "inset 0 2px 10px oklch(var(--shade) / 0.14), inset 0 0 0 1px var(--color-rule)",
            transformStyle: shouldReduceMotion ? undefined : "preserve-3d",
          }}
        >
          {/* Radial sunburst tissue hairline */}
          <svg
            viewBox="0 0 200 150"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-70"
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

          {/* Lifted interior contents: thumbnail, price slip, metadata, and actions */}
          <motion.div
            animate={
              shouldReduceMotion
                ? { opacity: 1 }
                : {
                    z: isOpen ? 28 : 4,
                    y: isOpen ? -2 : 0,
                    scale: isOpen ? 1.015 : 1,
                  }
            }
            transition={shouldReduceMotion ? { duration: 0 } : LID_SPRING}
            style={{
              transformStyle: shouldReduceMotion ? undefined : "preserve-3d",
              zIndex: isOpen ? 20 : 1,
            }}
            className="relative flex flex-1 flex-col justify-between gap-2.5"
          >
            <div className="relative">
              <ProductThumbnail
                imageUrl={item.imageUrl}
                title={item.title}
                storeName={item.storeName}
                category={item.category}
                className="aspect-[4/3] w-full shadow-[var(--cast-stock)]"
              />
              {item.status === "bought" && (
                <span className="stamp-pressed pointer-events-none absolute right-2 top-2 bg-[var(--color-cotton)] px-2 py-0.5 text-xs">
                  Bought
                </span>
              )}
            </div>

            {(item.size || item.color || item.brand) && (
              <div className="flex flex-wrap gap-1">
                {item.brand && (
                  <Pill variant="cotton" size="sm">
                    {item.brand}
                  </Pill>
                )}
                {item.size && (
                  <Pill variant="cotton" size="sm">
                    Size {item.size}
                  </Pill>
                )}
                {item.color && (
                  <Pill variant="cotton" size="sm">
                    {item.color}
                  </Pill>
                )}
              </div>
            )}

            {/* Cotton price slip + Edit & Open actions */}
            <div className="flex items-center justify-between gap-2 rounded-[var(--radius-input)] bg-[var(--color-cotton)] px-2.5 py-2 shadow-[var(--edge-stock),var(--cast-stock)]">
              <span className="fig-mono text-sm font-medium text-[var(--color-print)]">
                {formatPrice(item.priceAmount, item.currency)}
              </span>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="letterpress"
                  size="icon"
                  leftIcon="sliders"
                  onClick={(event) => {
                    event.stopPropagation();
                    onInspect(item);
                  }}
                  aria-label={`Edit details for ${item.title}`}
                />
                {safeHref && (
                  <LinkButton
                    href={safeHref}
                    external
                    variant="ink"
                    size="sm"
                    rightIcon="arrow-up-right"
                    onClick={(event) => event.stopPropagation()}
                  >
                    Open
                  </LinkButton>
                )}
              </div>
            </div>
          </motion.div>
        </div>

        {/* Top-hinged cotton-kraft keepsake lid */}
        <motion.div
          animate={
            shouldReduceMotion
              ? {
                  opacity: isOpen ? 0.08 : 1,
                  y: isOpen ? -10 : 0,
                }
              : {
                  rotateX: isOpen ? -36 : 0,
                  y: isOpen ? -14 : 0,
                  opacity: isOpen ? 0.14 : 1,
                }
          }
          transition={shouldReduceMotion ? { duration: 0 } : LID_SPRING}
          onClick={() => setIsPinnedOpen((prev) => !prev)}
          style={{
            transformOrigin: "50% 0%",
            transformStyle: shouldReduceMotion ? undefined : "preserve-3d",
            backgroundColor: "var(--color-box-lid)",
            backgroundImage: "var(--tex-cotton)",
            boxShadow: "var(--edge-stock), var(--cast-stock)",
            pointerEvents: isOpen ? "none" : "auto",
          }}
          className="absolute inset-x-3 top-3 bottom-7 z-10 flex cursor-pointer flex-col justify-between rounded-[var(--radius-input)] p-3.5"
        >
          {/* Top back hinge seam detail */}
          <div className="flex flex-col gap-3">
            <div
              aria-hidden="true"
              className="h-px w-full bg-[var(--color-hairline-strong)] opacity-45"
            />
            <div className="flex items-center justify-between gap-2">
              <StoreBadge storeId={item.storeId} storeName={item.storeName} />
              <span className="fig-mono text-xs text-[var(--color-muted)]">
                {formatRelativeAge(item.createdAt)}
              </span>
            </div>
          </div>

          <div className="my-auto flex flex-col gap-2 py-2">
            <h3 className="line-clamp-3 text-[16px] font-medium leading-snug text-[var(--color-print)]">
              {item.title}
            </h3>
            <span className="fig-mono text-sm font-medium text-[var(--color-ink-2)]">
              {formatPrice(item.priceAmount, item.currency)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            {item.status === "bought" ? (
              <span className="stamp-pressed bg-[var(--color-cotton)] px-2 py-0.5 text-xs">
                Bought
              </span>
            ) : (
              <span className="text-xs text-[var(--color-muted)]">
                Hover or tap to open
              </span>
            )}
          </div>

          {/* Coral ribbon pull-tab anchored to front lip */}
          <div
            aria-hidden="true"
            className="absolute -bottom-3.5 left-1/2 flex h-4 w-12 -translate-x-1/2 items-center justify-center rounded-b-[var(--radius-input)] shadow-[var(--cast-stock)]"
            style={{ backgroundColor: "var(--color-box-ribbon)" }}
          >
            <span className="h-0.5 w-5 rounded-full bg-[var(--color-cotton)] opacity-80" />
          </div>
        </motion.div>

        {/* Subtle bottom carton lip */}
        <div className="mt-2 flex items-center justify-between px-1">
          <span className="text-xs font-medium text-[var(--color-muted)]">
            {item.storeName}
          </span>
          <button
            type="button"
            onClick={() => setIsPinnedOpen((prev) => !prev)}
            className="cursor-pointer text-xs font-medium text-[var(--color-ink-2)] underline-offset-4 hover:underline"
          >
            {isOpen ? "Close box" : "Open box"}
          </button>
        </div>
      </motion.div>
    </motion.article>
  );
}
