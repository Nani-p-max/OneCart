"use client";

import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type PanInfo,
} from "framer-motion";
import { Button } from "@/components/ui";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type JSX,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { formatPrice } from "@/lib/format";
import type { CartItem, StoreId } from "@/lib/types";
import { HairlineStageGrid, type OrbitAnchor } from "./HairlineStageGrid";
import { ProductThumbnail } from "./ProductThumbnail";
import { StoreBadge } from "./StoreBadge";

export type StageFormation = "stack" | "fan" | "orbit";

export interface CartStage3DProps {
  items: CartItem[];
  onInspect: (item: CartItem) => void;
  onLoadSample: () => void;
  recentSavedId?: string | null;
}

interface ShowcaseEntry {
  id: string;
  storeId: StoreId;
  storeName: string;
  title: string;
  priceAmount: number;
  image: string;
}

const SHOWCASE_CARDS: ShowcaseEntry[] = [
  {
    id: "showcase-myntra-sneaker",
    storeId: "myntra",
    storeName: "Myntra",
    title: "Runner Low Suede",
    priceAmount: 6499,
    image: "/products/sneaker.jpg",
  },
  {
    id: "showcase-amazon-watch",
    storeId: "amazon",
    storeName: "Amazon",
    title: "Steel Chronograph",
    priceAmount: 14990,
    image: "/products/watch.jpg",
  },
  {
    id: "showcase-zara-sunglasses",
    storeId: "zara",
    storeName: "Zara",
    title: "Acetate Sun Frames",
    priceAmount: 3590,
    image: "/products/sunglasses.jpg",
  },
  {
    id: "showcase-flipkart-chair",
    storeId: "flipkart",
    storeName: "Flipkart",
    title: "Velvet Accent Chair",
    priceAmount: 18490,
    image: "/products/chair.jpg",
  },
];

const FORMATION_OPTIONS: Array<{ value: StageFormation; label: string }> = [
  { value: "stack", label: "Stack" },
  { value: "fan", label: "Fan" },
  { value: "orbit", label: "Orbit" },
];

const REST_TILT_X = 5;
const REST_TILT_Y = -10;
const REST_ROTATE_Z = -6;
const SPRING_STAGE = { stiffness: 250, damping: 26, mass: 0.9 };

export function CartStage3D({
  items,
  onInspect,
  onLoadSample,
  recentSavedId = null,
}: CartStage3DProps): JSX.Element {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const isShowcase = items.length === 0;
  const realItems = useMemo(() => items.slice(0, 5), [items]);
  const cardCount = isShowcase ? SHOWCASE_CARDS.length : realItems.length;

  const [formation, setFormation] = useState<StageFormation>("stack");
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [arrivalPulseId, setArrivalPulseId] = useState<string | null>(null);

  useEffect(() => {
    if (activeIndex >= cardCount && cardCount > 0) {
      setActiveIndex(0);
    }
  }, [activeIndex, cardCount]);

  // Tactile spring arrival when recentSavedId matches an item in the stage
  useEffect(() => {
    if (!recentSavedId || isShowcase) return;
    const matchedIdx = realItems.findIndex((item) => item.id === recentSavedId);
    if (matchedIdx !== -1) {
      setActiveIndex(matchedIdx);
      setArrivalPulseId(recentSavedId);
      const timer = setTimeout(() => {
        setArrivalPulseId((curr) => (curr === recentSavedId ? null : curr));
      }, 900);
      return () => clearTimeout(timer);
    }
  }, [recentSavedId, realItems, isShowcase]);

  // Scroll-linked 3D levitation as the hero scrolls
  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ["start start", "end start"],
  });
  const scrollLevitateY = useTransform(scrollYProgress, [0, 1], [0, -24]);
  const scrollRotateZ = useTransform(
    scrollYProgress,
    [0, 1],
    [REST_ROTATE_Z, -2]
  );

  // Spring-damped pointer tilt rig around sculpted resting angle
  const rawTiltX = useMotionValue(REST_TILT_X);
  const rawTiltY = useMotionValue(REST_TILT_Y);
  const rawPointerX = useMotionValue(50);
  const rawPointerY = useMotionValue(35);

  const tiltX = useSpring(rawTiltX, { stiffness: 210, damping: 24 });
  const tiltY = useSpring(rawTiltY, { stiffness: 210, damping: 24 });
  const pointerX = useSpring(rawPointerX, { stiffness: 200, damping: 28 });
  const pointerY = useSpring(rawPointerY, { stiffness: 200, damping: 28 });

  // Inverse ground contact shadow translation (Plane 1, Z = -24px)
  const shadowX = useTransform(tiltY, [-20, 4], [18, -18]);
  const shadowY = useTransform(tiltX, [-4, 14], [-10, 10]);

  // Daylight specular sheen tracking pointer on front slab
  const sheenBg = useMotionTemplate`radial-gradient(240px circle at ${pointerX}% ${pointerY}%, color-mix(in oklab, var(--color-cotton) 58%, transparent), transparent 72%)`;

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    rawTiltY.set(REST_TILT_Y + (px - 0.5) * 14);
    rawTiltX.set(REST_TILT_X + (0.5 - py) * 10);
    rawPointerX.set(px * 100);
    rawPointerY.set(py * 100);
  };

  const handleMouseLeave = () => {
    rawTiltX.set(REST_TILT_X);
    rawTiltY.set(REST_TILT_Y);
    rawPointerX.set(50);
    rawPointerY.set(35);
    setHoveredIndex(null);
  };

  const handlePrev = useCallback(() => {
    if (cardCount <= 1) return;
    setActiveIndex((prev) => (prev - 1 + cardCount) % cardCount);
  }, [cardCount]);

  const handleNext = useCallback(() => {
    if (cardCount <= 1) return;
    setActiveIndex((prev) => (prev + 1) % cardCount);
  }, [cardCount]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      handlePrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      handleNext();
    }
  };

  const handleStackDragEnd = (
    _event: globalThis.MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (cardCount <= 1) return;
    if (info.offset.x < -44 || info.velocity.x < -300) {
      handleNext();
    } else if (info.offset.x > 44 || info.velocity.x > 300) {
      handlePrev();
    }
  };

  // Precompute orbit coordinates for both cards and Plane 0 hairline tethers
  const orbitAnchors: OrbitAnchor[] = useMemo(() => {
    return Array.from({ length: cardCount }, (_, idx) => {
      if (idx === activeIndex) {
        return { x: 0, y: -4, active: true };
      }
      const relativeStep = (idx - activeIndex + cardCount) % cardCount;
      const satelliteCount = Math.max(1, cardCount - 1);
      const angle =
        ((relativeStep - 1) / satelliteCount) * Math.PI * 1.45 -
        Math.PI * 0.72;
      const radiusX = 148;
      const radiusY = 44;
      return {
        x: Math.round(Math.sin(angle) * radiusX),
        y: Math.round(Math.cos(angle) * radiusY - 10),
        active: false,
      };
    });
  }, [activeIndex, cardCount]);

  return (
    <div
      ref={stageRef}
      tabIndex={0}
      role="region"
      aria-label="Interactive 3D cart showcase. Use left and right arrow keys to cycle items."
      onKeyDown={handleKeyDown}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative flex min-h-[390px] flex-col items-center justify-between rounded-3xl py-2 outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] focus-visible:ring-offset-2 sm:min-h-[430px]"
    >
      {/* Free-Floating Multi-Plane 3D Perspective Rig */}
      <div
        className="relative flex h-[320px] w-full items-center justify-center sm:h-[350px]"
        style={{ perspective: prefersReducedMotion ? undefined : 1400 }}
      >
        <motion.div
          style={{
            y: prefersReducedMotion ? 0 : scrollLevitateY,
            rotateX: prefersReducedMotion ? 0 : tiltX,
            rotateY: prefersReducedMotion ? 0 : tiltY,
            rotateZ: prefersReducedMotion
              ? 0
              : formation === "stack"
                ? scrollRotateZ
                : 0,
            transformStyle: prefersReducedMotion ? "flat" : "preserve-3d",
          }}
          className="relative flex h-full w-full items-center justify-center"
        >
          {/* Plane 0 (Z = -60px): Open-air circular sunburst + orbit reticle */}
          <HairlineStageGrid
            formation={formation}
            orbitAnchors={orbitAnchors}
            reducedMotion={prefersReducedMotion}
          />

          {/* Plane 1 (Z = -24px): Inverse-shifting ground contact shadow */}
          <motion.div
            aria-hidden="true"
            style={{
              x: prefersReducedMotion ? 0 : shadowX,
              y: prefersReducedMotion ? 0 : shadowY,
              transform: prefersReducedMotion ? undefined : "translateZ(-24px)",
              background: "var(--cast-floor-shadow)",
            }}
            className="pointer-events-none absolute bottom-4 h-12 w-[270px] rounded-full"
          />

          {/* Plane 2 (Z = 0px..+70px): Interactive 3D Card Formation */}
          <div
            className="relative flex h-[258px] w-[228px] items-center justify-center sm:h-[268px] sm:w-[244px]"
            style={{
              transformStyle: prefersReducedMotion ? "flat" : "preserve-3d",
            }}
          >
            {(isShowcase ? SHOWCASE_CARDS : realItems).map((entry, idx) => {
              const isFront = idx === activeIndex;
              const isArriving =
                !isShowcase && arrivalPulseId === entry.id && isFront;
              const offset = (idx - activeIndex + cardCount) % cardCount;
              const signedOffset = idx - activeIndex;
              const isHovered = hoveredIndex === idx;

              let targetX = 0;
              let targetY = 0;
              let targetZ = 0;
              let targetRotateY = 0;
              let targetRotateZ = 0;
              let targetScale = 1;
              let targetOpacity = 1;
              let zLayer = cardCount - offset;

              if (prefersReducedMotion) {
                targetX = isFront ? 0 : signedOffset * 18;
                targetY = 0;
                targetZ = 0;
                targetRotateY = 0;
                targetRotateZ = 0;
                targetScale = isFront ? 1 : 0.94;
                targetOpacity = isFront ? 1 : 0.35;
              } else if (formation === "stack") {
                targetX = offset * 16;
                targetY = offset * -5;
                targetZ = isArriving ? 70 : isFront ? 34 : -offset * 38;
                targetRotateY = offset * -2.2;
                targetRotateZ = offset * 2.6;
                targetScale = isArriving ? 1.03 : 1 - offset * 0.045;
                targetOpacity = Math.max(0.45, 1 - offset * 0.16);
              } else if (formation === "fan") {
                const centerSpread = idx - (cardCount - 1) / 2;
                const hoverPart =
                  hoveredIndex !== null && hoveredIndex !== idx
                    ? idx < hoveredIndex
                      ? -14
                      : 14
                    : 0;
                targetX = centerSpread * 58 + hoverPart;
                targetY =
                  Math.abs(centerSpread) * 7 -
                  (isHovered ? 14 : isFront ? 6 : 0);
                targetZ = isHovered
                  ? 64
                  : isFront
                    ? 36
                    : -Math.abs(centerSpread) * 24;
                targetRotateY = centerSpread * -10;
                targetRotateZ = centerSpread * 4.2;
                targetScale = isHovered || isFront ? 1 : 0.92;
                targetOpacity = isHovered || isFront ? 1 : 0.88;
                zLayer = isHovered
                  ? cardCount + 4
                  : isFront
                    ? cardCount + 2
                    : cardCount - Math.abs(Math.round(centerSpread));
              } else {
                const anchor = orbitAnchors[idx] ?? {
                  x: 0,
                  y: 0,
                  active: isFront,
                };
                targetX = anchor.x;
                targetY = anchor.y - (isHovered && !isFront ? 6 : 0);
                targetZ = isFront ? 68 : -24 - (idx % 2) * 18;
                targetRotateY = isFront ? 0 : anchor.x * -0.08;
                targetRotateZ = 0;
                targetScale = isFront ? 1 : isHovered ? 0.82 : 0.76;
                targetOpacity = isFront ? 1 : isHovered ? 0.94 : 0.82;
                zLayer = isFront
                  ? cardCount + 4
                  : isHovered
                    ? cardCount + 1
                    : 1;
              }

              const showcaseEntry = isShowcase ? (entry as ShowcaseEntry) : null;
              const realItem = !isShowcase ? (entry as CartItem) : null;
              const title = showcaseEntry ? showcaseEntry.title : realItem!.title;
              const storeId = showcaseEntry
                ? showcaseEntry.storeId
                : realItem!.storeId;
              const storeName = showcaseEntry
                ? showcaseEntry.storeName
                : realItem!.storeName;
              const price = formatPrice(
                showcaseEntry ? showcaseEntry.priceAmount : realItem!.priceAmount,
                showcaseEntry ? "INR" : realItem!.currency
              );

              const canDrag =
                formation === "stack" &&
                isFront &&
                !prefersReducedMotion &&
                cardCount > 1;

              return (
                <motion.div
                  key={entry.id}
                  role="button"
                  tabIndex={isFront || formation !== "stack" ? 0 : -1}
                  aria-label={
                    isShowcase
                      ? `Select ${title} from ${storeName}`
                      : isFront
                        ? `Inspect ${title}`
                        : `Bring ${title} to front`
                  }
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() =>
                    setHoveredIndex((curr) => (curr === idx ? null : curr))
                  }
                  onFocus={() => setHoveredIndex(idx)}
                  onBlur={() =>
                    setHoveredIndex((curr) => (curr === idx ? null : curr))
                  }
                  onClick={() => {
                    if (isShowcase) {
                      setActiveIndex(idx);
                      return;
                    }
                    if (isFront && realItem) {
                      onInspect(realItem);
                    } else {
                      setActiveIndex(idx);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      e.stopPropagation();
                      if (isShowcase) {
                        setActiveIndex(idx);
                      } else if (isFront && realItem) {
                        onInspect(realItem);
                      } else {
                        setActiveIndex(idx);
                      }
                    }
                  }}
                  drag={canDrag ? "x" : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.28}
                  onDragEnd={canDrag ? handleStackDragEnd : undefined}
                  whileDrag={canDrag ? { scale: 1.02 } : undefined}
                  initial={
                    isArriving && !prefersReducedMotion
                      ? { y: -32, z: 96, scale: 1.06, opacity: 0.7 }
                      : false
                  }
                  animate={{
                    x: targetX,
                    y: targetY,
                    z: targetZ,
                    rotateY: targetRotateY,
                    rotateZ: targetRotateZ,
                    scale: targetScale,
                    opacity: targetOpacity,
                  }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0.16 }
                      : { type: "spring", ...SPRING_STAGE }
                  }
                  style={{
                    zIndex: zLayer,
                    transformStyle: prefersReducedMotion ? "flat" : "preserve-3d",
                    cursor: "pointer",
                  }}
                  className="card-3d-slab absolute inset-0 flex flex-col justify-between overflow-hidden rounded-[var(--radius-card)] p-2.5 select-none"
                >
                  {/* Daylight specular sheen tracking pointer on front slab */}
                  {isFront && !prefersReducedMotion && (
                    <motion.div
                      aria-hidden="true"
                      style={{ backgroundImage: sheenBg }}
                      className="pointer-events-none absolute inset-0 z-10 rounded-[var(--radius-card)]"
                    />
                  )}

                  {showcaseEntry ? (
                    <div className="h-[164px] w-full shrink-0 overflow-hidden rounded-[var(--radius-input)] bg-[var(--color-paper-2)] sm:h-[172px]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={showcaseEntry.image}
                        alt={showcaseEntry.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <ProductThumbnail
                      imageUrl={realItem!.imageUrl}
                      title={realItem!.title}
                      storeName={realItem!.storeName}
                      category={realItem!.category}
                      borderless
                      className="h-[164px] w-full shrink-0 sm:h-[172px]"
                    />
                  )}

                  <div className="relative z-10 flex flex-1 flex-col justify-between pt-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <StoreBadge storeId={storeId} storeName={storeName} />
                      <span className="fig-mono text-xs font-medium text-[var(--color-print)]">
                        {price}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs font-medium leading-snug text-[var(--color-print)]">
                      {title}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </div>

      {/* Single Floating Cotton Pill Capsule Underneath Shadow */}
      <div className="relative z-20 mt-1 flex flex-wrap items-center justify-center gap-2.5">
        <div className="nav-pill-float inline-flex items-center gap-1 p-1.5">
          <div
            role="tablist"
            aria-label="Stage formation"
            className="inline-flex items-center gap-0.5"
          >
            {FORMATION_OPTIONS.map((opt) => {
              const active = formation === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFormation(opt.value)}
                  className="relative z-10 inline-flex min-h-[30px] items-center rounded-full px-3 text-xs font-medium transition-colors duration-150"
                  style={{
                    color: active ? "var(--color-print)" : "var(--color-muted)",
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="stage-formation-pill"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0.01 }
                          : { type: "spring", stiffness: 420, damping: 32 }
                      }
                      className="cotton-stock absolute inset-0 -z-10 rounded-full"
                    />
                  )}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <span
            aria-hidden="true"
            className="mx-1 h-4 w-px bg-[var(--color-rule)]"
          />

          <Button
            type="button"
            variant="ghost"
            size="icon"
            pill
            leftIcon="chevron-left"
            onClick={handlePrev}
            disabled={cardCount <= 1}
            aria-label="Previous card"
            className="h-[30px] min-h-0 w-[30px] p-0 text-[var(--color-ink-2)]"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            pill
            leftIcon="chevron-right"
            onClick={handleNext}
            disabled={cardCount <= 1}
            aria-label="Next card"
            className="h-[30px] min-h-0 w-[30px] p-0 text-[var(--color-ink-2)]"
          />
        </div>

        {isShowcase && (
          <Button
            type="button"
            variant="soft"
            size="sm"
            pill
            onClick={onLoadSample}
            className="min-h-[38px] text-xs"
          >
            Load sample cart
          </Button>
        )}
      </div>
    </div>
  );
}
