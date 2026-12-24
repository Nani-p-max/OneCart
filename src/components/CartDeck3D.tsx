"use client";

import {
  motion,
  useMotionValue,
  useSpring,
} from "framer-motion";
import { ChevronLeft, ChevronRight, Layers } from "lucide-react";
import { useEffect, useState, type KeyboardEvent, type MouseEvent } from "react";
import type { CartItem } from "@/lib/types";
import { ProductThumbnail } from "./ProductThumbnail";

export function CartDeck3D({
  items,
  onInspect,
  onLoadSample,
}: {
  items: CartItem[];
  onInspect: (item: CartItem) => void;
  onLoadSample: () => void;
}) {
  const deckItems = items.slice(0, 5);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (activeIndex >= deckItems.length && deckItems.length > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, deckItems.length]);

  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const tiltX = useSpring(rawTiltX, { stiffness: 220, damping: 26 });
  const tiltY = useSpring(rawTiltY, { stiffness: 220, damping: 26 });

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    rawTiltY.set((px - 0.5) * 14);
    rawTiltX.set((0.5 - py) * 9);
  };

  const handleMouseLeave = () => {
    rawTiltX.set(0);
    rawTiltY.set(0);
  };

  const handlePrev = () => {
    if (deckItems.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + deckItems.length) % deckItems.length);
  };

  const handleNext = () => {
    if (deckItems.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % deckItems.length);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      handlePrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      handleNext();
    }
  };

  if (deckItems.length === 0) {
    return (
      <div className="desk-stage flex min-h-[340px] flex-col items-center justify-center rounded-[var(--radius-groove)] border border-[var(--color-rule)] p-6">
        <div className="cotton-stock max-w-sm rounded-[var(--radius-card)] p-6 text-left">
          <div className="flex items-center gap-2 text-sm font-medium text-[var(--color-print)]">
            <Layers size={16} strokeWidth={1.5} />
            <span>Your cart desk is clear</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[var(--color-muted)]">
            Share a product from Amazon, Myntra, Flipkart, or Zara, or paste a
            link on the left to stack it here.
          </p>
          <button
            type="button"
            onClick={onLoadSample}
            className="btn-letterpress mt-4 inline-flex items-center px-3.5 text-sm"
          >
            Load 5 sample items
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Recent saved items 3D deck. Use left and right arrow keys to flip cards."
      onKeyDown={handleKeyDown}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="desk-stage relative flex min-h-[360px] flex-col justify-between rounded-[var(--radius-groove)] border border-[var(--color-rule)] p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--color-muted)]">
          Recent stack
        </span>
        <div className="flex items-center gap-1.5">
          <span className="fig-mono mr-1 text-xs text-[var(--color-muted)]">
            {activeIndex + 1} / {deckItems.length}
          </span>
          <button
            type="button"
            onClick={handlePrev}
            disabled={deckItems.length <= 1}
            aria-label="Previous card in stack"
            className="btn-letterpress inline-flex min-h-[32px] w-8 items-center justify-center disabled:opacity-40"
          >
            <ChevronLeft size={16} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={handleNext}
            disabled={deckItems.length <= 1}
            aria-label="Next card in stack"
            className="btn-letterpress inline-flex min-h-[32px] w-8 items-center justify-center disabled:opacity-40"
          >
            <ChevronRight size={16} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* 3D Perspective Stage */}
      <div
        className="relative my-4 flex h-[270px] w-full items-center justify-center"
        style={{ perspective: 1200 }}
      >
        <motion.div
          style={{
            rotateX: tiltX,
            rotateY: tiltY,
            transformStyle: "preserve-3d",
          }}
          className="relative h-full w-full max-w-[300px]"
        >
          {deckItems.map((item, idx) => {
            const offset =
              (idx - activeIndex + deckItems.length) % deckItems.length;
            const isFront = offset === 0;
            const translateX = offset * 14;
            const translateY = offset * -5;
            const translateZ = -offset * 46;
            const rotateZ = offset * 2.2;
            const scale = 1 - offset * 0.045;
            const opacity = Math.max(0.45, 1 - offset * 0.16);

            return (
              <motion.div
                key={item.id}
                role="button"
                tabIndex={isFront ? 0 : -1}
                aria-label={
                  isFront
                    ? `View details for ${item.title}`
                    : `Bring ${item.title} to front`
                }
                onClick={() => {
                  if (isFront) onInspect(item);
                  else setActiveIndex(idx);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.stopPropagation();
                    if (isFront) onInspect(item);
                    else setActiveIndex(idx);
                  }
                }}
                animate={{
                  x: translateX,
                  y: translateY,
                  z: translateZ,
                  rotateZ,
                  scale,
                  opacity,
                }}
                transition={{
                  type: "spring",
                  stiffness: 280,
                  damping: 26,
                }}
                style={{
                  zIndex: deckItems.length - offset,
                  transformStyle: "preserve-3d",
                  cursor: "pointer",
                }}
                className="cotton-stock absolute inset-0 overflow-hidden rounded-[var(--radius-card)] p-1.5"
              >
                <ProductThumbnail
                  imageUrl={item.imageUrl}
                  title={item.title}
                  storeName={item.storeName}
                  category={item.category}
                  borderless
                  className="h-full w-full"
                />
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      <p className="text-xs text-[var(--color-muted)]">
        Click the front image for details, or click a back card or use arrow
        keys to flip
      </p>
    </div>
  );
}
