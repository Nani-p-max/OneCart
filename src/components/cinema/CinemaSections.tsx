"use client";

import { useEffect, useRef, type JSX } from "react";
import { useReducedMotion } from "framer-motion";
import { Button, LinkButton, Pill } from "@/components/ui";
import { LandingBoxGallery } from "@/components/boxes/LandingBoxGallery";
import { CinemaFooter } from "./CinemaFooter";
import type { PbrProductKey } from "./glbLoader";

export interface CinemaSectionsProps {
  sneakerVariant: string;
  sneakerVariants: string[];
  onSelectSneakerVariant: (variant: string) => void;
  finaleProduct: PbrProductKey;
  onSelectFinaleProduct: (product: PbrProductKey) => void;
  onOpenShareHelp: () => void;
}

const FINALE_PRODUCTS: { key: PbrProductKey; label: string }[] = [
  { key: "sneaker", label: "Sneaker" },
  { key: "watch", label: "Watch" },
  { key: "sunglasses", label: "Sunglasses" },
  { key: "chair", label: "Chair" },
  { key: "lamp", label: "Lamp" },
];

function formatVariantLabel(raw: string): string {
  if (!raw) return raw;
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
}

export function CinemaSections({
  sneakerVariant,
  sneakerVariants,
  onSelectSneakerVariant,
  finaleProduct,
  onSelectFinaleProduct,
  onOpenShareHelp,
}: CinemaSectionsProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const sections = Array.from(container.querySelectorAll<HTMLElement>("section[data-chapter]"));

    if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
      sections.forEach((sec) => sec.classList.add("in"));
      return;
    }

    container.classList.add("js-reveal");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 }
    );

    sections.forEach((sec) => {
      if (sec.dataset.chapter === "hero") {
        sec.classList.add("in");
      } else {
        observer.observe(sec);
      }
    });

    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  return (
    <div ref={containerRef} className="relative z-10 w-full">
      {/* Chapter 00: Hero */}
      <section
        data-chapter="hero"
        data-theme="dark"
        aria-label="Opening"
        className="in relative flex min-h-[100svh] items-end bg-[var(--color-chapter-dark)] pb-14 pt-28 sm:items-center sm:pb-16 sm:pt-32"
      >
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-end gap-8 px-5 sm:px-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <h1 className="display-head text-4xl leading-[1.03] text-[var(--color-cinema-ink)] sm:text-5xl lg:text-6xl">
              <span className="block overflow-hidden">
                <span className="line-rise block">Good taste deserves</span>
              </span>
              <span className="block overflow-hidden">
                <span className="line-rise d1 block">one quiet room</span>
              </span>
            </h1>

            <p className="reveal d2 mt-5 max-w-md text-base leading-relaxed text-[var(--color-cinema-muted)] sm:text-lg">
              You find it once. Never lose it in forty tabs again
            </p>

            <div className="reveal d3 mt-7 flex flex-wrap items-center gap-4">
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

            {sneakerVariants.length > 0 && (
              <div
                className="reveal d3 mt-6 flex flex-wrap items-center gap-2"
                role="group"
                aria-label="Sneaker colorway"
              >
                {sneakerVariants.map((variant) => {
                  const active = sneakerVariant === variant;
                  return (
                    <Button
                      key={variant}
                      type="button"
                      size="sm"
                      pill
                      variant={active ? "cinema" : "cinema-ghost"}
                      aria-pressed={active}
                      onClick={() => onSelectSneakerVariant(variant)}
                    >
                      {formatVariantLabel(variant)}
                    </Button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right open negative space for the 3D PBR sneaker */}
          <div className="hidden lg:col-span-6 lg:block" aria-hidden="true" />
        </div>
      </section>

      {/* Chapter 01: Chronograph Watch */}
      <section
        data-chapter="01"
        data-theme="light"
        aria-label="Memory"
        className="relative flex min-h-[100svh] items-end bg-[var(--color-chapter-paper)] pb-16 pt-28 sm:items-center sm:pt-32"
      >
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 px-5 sm:px-8 lg:grid-cols-12">
          {/* Left open stage for the 3D PBR Chronograph Watch */}
          <div className="hidden lg:col-span-6 lg:block" aria-hidden="true" />

          <div className="lg:col-span-6">
            <span
              aria-hidden="true"
              className="reveal display-head block text-6xl leading-none text-[var(--color-chapter-num)] sm:text-7xl"
            >
              01
            </span>
            <h2 className="reveal d1 display-head mt-3 text-3xl leading-[1.06] text-[var(--color-ink)] sm:text-4xl lg:text-5xl">
              You spot it once. You remember it all week
            </h2>
            <p className="reveal d2 mt-4 max-w-md text-base leading-relaxed text-[var(--color-muted)] sm:text-lg">
              Every store pulls you somewhere else. Keep what caught your eye before it disappears
            </p>
          </div>
        </div>
      </section>

      {/* Chapter 02: Velvet Armchair & Sunglasses */}
      <section
        data-chapter="02"
        data-theme="dark"
        aria-label="Calm"
        className="relative flex min-h-[100svh] items-end bg-[var(--color-chapter-espresso)] pb-16 pt-28 sm:items-center sm:pt-32"
      >
        <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 px-5 sm:px-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <span
              aria-hidden="true"
              className="reveal display-head block text-6xl leading-none text-[var(--color-chapter-num-dark)] sm:text-7xl"
            >
              02
            </span>
            <h2 className="reveal d1 display-head mt-3 text-3xl leading-[1.06] text-[var(--color-cinema-ink)] sm:text-4xl lg:text-5xl">
              Everything you love, never two taps away
            </h2>
            <p className="reveal d2 mt-4 max-w-md text-base leading-relaxed text-[var(--color-cinema-muted)] sm:text-lg">
              Hold every piece until the moment feels right
            </p>
          </div>

          {/* Right open stage for the 3D PBR Velvet Armchair & Sunglasses */}
          <div className="hidden lg:col-span-6 lg:block" aria-hidden="true" />
        </div>
      </section>

      {/* Chapter 03: Bernice Keepsake Boxes */}
      <section
        id="act-boxes"
        data-chapter="03"
        data-theme="light"
        aria-label="Keepsake boxes"
        className="relative flex min-h-[100svh] items-center bg-[var(--color-chapter-cotton)] px-5 pb-20 pt-28 sm:px-8 sm:pb-24 sm:pt-32"
      >
        <div className="mx-auto w-full max-w-6xl">
          <LandingBoxGallery />
        </div>
      </section>

      {/* Chapter 04: Studio Turntable Finale & Dark Footer */}
      <section
        data-chapter="04"
        data-theme="dark"
        aria-label="Finale"
        className="relative flex min-h-[100svh] flex-col justify-end bg-[var(--color-chapter-dark)] px-5 pb-8 pt-56 sm:px-8 sm:pt-64"
      >
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-10">
          <div className="flex flex-col items-center text-center">
            <div className="reveal flex flex-wrap items-center justify-center gap-2">
              <div
                className="flex flex-wrap items-center justify-center gap-1.5"
                role="group"
                aria-label="Inspect 3D product"
              >
                {FINALE_PRODUCTS.map((item) => {
                  const active = finaleProduct === item.key;
                  return (
                    <Button
                      key={item.key}
                      type="button"
                      size="sm"
                      pill
                      variant={active ? "cinema" : "cinema-ghost"}
                      aria-pressed={active}
                      onClick={() => onSelectFinaleProduct(item.key)}
                    >
                      {item.label}
                    </Button>
                  );
                })}
              </div>

              <Pill variant="cinema" size="sm" icon="rotate-cw">
                Drag to rotate
              </Pill>
            </div>

            <h2 className="reveal d1 display-head mt-7 max-w-2xl text-3xl leading-[1.06] text-[var(--color-cinema-ink)] sm:text-5xl">
              Stop hunting for what you already found
            </h2>

            <div className="reveal d2 mt-7">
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

          <div className="w-full">
            <CinemaFooter onOpenShareHelp={onOpenShareHelp} />
          </div>
        </div>
      </section>
    </div>
  );
}
