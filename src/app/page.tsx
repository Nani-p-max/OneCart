"use client";

import { useReducedMotion } from "framer-motion";
import { useState } from "react";
import { ClosingFooter3D } from "@/components/landing/ClosingFooter3D";
import { HeroScene3D } from "@/components/landing/HeroScene3D";
import { LiveShowcase3D } from "@/components/landing/LiveShowcase3D";
import { PwaFeature3D } from "@/components/landing/PwaFeature3D";
import { ScrollChoreography3D } from "@/components/landing/ScrollChoreography3D";
import {
  Button,
  Dialog,
  LinkButton,
  Navbar,
  Pill,
  Surface,
} from "@/components/ui";

export default function LandingPage() {
  const shouldReduceMotion = useReducedMotion();
  const [showShareHelp, setShowShareHelp] = useState(false);

  const scrollToShowcase = () => {
    const el = document.getElementById("showcase");
    if (!el) return;
    el.scrollIntoView({
      behavior: shouldReduceMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  return (
    <div className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)]">
      {/* Section 1: Full-Bleed Airy 3D Hero */}
      <section id="hero" className="hero-atmosphere">
        <Navbar
          activeRoute="landing"
          onOpenShareHelp={() => setShowShareHelp(true)}
          primaryLabel="Open Cart"
          primaryHref="/cart"
        />

        <div className="mx-auto grid max-w-[1400px] grid-cols-1 items-center gap-8 px-4 pb-10 pt-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:pb-12 lg:pt-6">
          <div className="min-w-0 space-y-6 lg:col-span-5">
            <div className="flex flex-wrap items-center gap-2">
              <Pill variant="cotton" icon="layers">
                Every online store
              </Pill>
              <Pill variant="cotton" icon="shield-check">
                Local-first cart
              </Pill>
            </div>

            <div className="space-y-3.5">
              <h1 className="display-head text-4xl leading-[1.03] tracking-[-0.035em] text-[var(--color-ink)] sm:text-5xl lg:text-[54px]">
                Drop a link
                <br />
                Your cart starts here
              </h1>
              <p className="max-w-md text-[15px] leading-relaxed text-[var(--color-ink-2)]">
                Save products from Amazon, Myntra, Flipkart, and Zara in one
                tactile 3D stack.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <LinkButton
                href="/cart"
                variant="ink"
                size="lg"
                pill
                rightIcon="arrow-up-right"
              >
                Open OneCart
              </LinkButton>
              <Button
                type="button"
                variant="soft"
                size="lg"
                pill
                onClick={scrollToShowcase}
              >
                Explore 3D
              </Button>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-7">
            <HeroScene3D onExploreStage={scrollToShowcase} />
          </div>
        </div>
      </section>

      {/* Section 2: Scroll-Linked 3D Choreography */}
      <ScrollChoreography3D />

      {/* Section 3: Interactive 3D Card Showcase */}
      <LiveShowcase3D />

      {/* Section 4: Interactive 3D PWA Share Receiver */}
      <PwaFeature3D onOpenShareHelp={() => setShowShareHelp(true)} />

      {/* Section 5: Scroll-Triggered Rising Tray CTA + Oversized Wordmark Footer */}
      <ClosingFooter3D onOpenShareHelp={() => setShowShareHelp(true)} />

      <Dialog
        open={showShareHelp}
        onClose={() => setShowShareHelp(false)}
        title="Save from any app"
        icon="share"
      >
        <div className="space-y-3 text-sm leading-relaxed text-[var(--color-ink-2)]">
          <Surface variant="plain" rounded="card" className="space-y-1 p-3">
            <p className="font-medium text-[var(--color-print)]">
              Android (Chrome / Edge)
            </p>
            <p className="text-xs text-[var(--color-muted)]">
              Install OneCart to your home screen. Then tap Share inside
              Amazon, Myntra, Flipkart, or Zara and pick OneCart from the Android
              Share Sheet.
            </p>
          </Surface>

          <Surface variant="plain" rounded="card" className="space-y-1 p-3">
            <p className="font-medium text-[var(--color-print)]">
              iPhone & Desktop
            </p>
            <p className="text-xs text-[var(--color-muted)]">
              Copy the product link in your shopping app or browser, open
              OneCart, and tap Paste.
            </p>
          </Surface>
        </div>
      </Dialog>
    </div>
  );
}
