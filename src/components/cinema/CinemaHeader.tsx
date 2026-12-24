"use client";

import { useEffect, useState, type JSX } from "react";
import { usePwaInstall } from "@/components/PwaRegistrar";
import { Button, Icon, LinkButton, Wordmark } from "@/components/ui";

export interface CinemaHeaderProps {
  itemCount: number;
  onOpenShareHelp: () => void;
}

export function CinemaHeader({
  itemCount,
  onOpenShareHelp,
}: CinemaHeaderProps): JSX.Element {
  const { canInstall, promptInstall } = usePwaInstall();
  const [isLightSection, setIsLightSection] = useState(false);

  useEffect(() => {
    let rafId = 0;

    const checkTheme = () => {
      rafId = 0;
      const probeY = window.innerHeight * 0.06;
      const themedSections =
        document.querySelectorAll<HTMLElement>("[data-theme]");
      let nextIsLight = false;
      for (const el of themedSections) {
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          nextIsLight = el.dataset.theme === "light";
          break;
        }
      }
      setIsLightSection((prev) => (prev === nextIsLight ? prev : nextIsLight));
    };

    const onScroll = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(checkTheme);
    };

    checkTheme();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const textLinkClass = isLightSection
    ? "text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]"
    : "text-[var(--color-cinema-ink)] hover:bg-[var(--color-cinema-glass)]";

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-5 pt-4 sm:px-8 sm:pt-5">
      <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between gap-3">
        {/* Left: Primary cart pill + quiet anchor & share guide */}
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-3">
          <LinkButton
            href="/cart"
            variant={isLightSection ? "ink" : "cinema"}
            size="sm"
            pill
          >
            Open Cart
          </LinkButton>

          <a
            href="#act-boxes"
            className={`hidden min-h-[34px] items-center rounded-[var(--radius-pill)] px-3 text-[13px] font-medium transition-colors duration-150 md:inline-flex ${textLinkClass}`}
          >
            The boxes
          </a>

          <span className="hidden md:inline-flex">
            <Button
              type="button"
              variant={isLightSection ? "ghost" : "cinema-ghost"}
              size="sm"
              pill
              onClick={onOpenShareHelp}
              className={isLightSection ? textLinkClass : undefined}
            >
              How to share
            </Button>
          </span>
        </div>

        {/* Center: Adaptive Wordmark */}
        <a
          href="#top"
          aria-label="OneCart top"
          className="pointer-events-auto inline-flex items-center rounded-[var(--radius-pill)] px-2 py-1"
        >
          <Wordmark
            size="md"
            className={
              isLightSection
                ? undefined
                : "[&>span]:text-[var(--color-cinema-ink)]"
            }
          />
        </a>

        {/* Right: Conditional Install + Circular Cart Icon with live fig-mono badge */}
        <div className="pointer-events-auto flex items-center gap-2">
          {canInstall && (
            <Button
              type="button"
              variant={isLightSection ? "soft" : "cinema-ghost"}
              size="sm"
              pill
              leftIcon="download"
              onClick={() => void promptInstall()}
            >
              Install
            </Button>
          )}

          <LinkButton
            href="/cart"
            variant={isLightSection ? "ink" : "cinema"}
            size="icon"
            pill
            aria-label={`Open cart (${itemCount} saved items)`}
            className="relative mr-1"
          >
            <Icon name="shopping-bag" size="sm" />
            {itemCount > 0 && (
              <span className="fig-mono absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--color-accent-2)] px-1 text-[10px] font-semibold text-[var(--color-board-type)]">
                {itemCount}
              </span>
            )}
          </LinkButton>
        </div>
      </div>
    </header>
  );
}
