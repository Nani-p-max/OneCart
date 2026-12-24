"use client";

import Link from "next/link";
import { usePwaInstall } from "@/components/PwaRegistrar";
import { Wordmark } from "./BrandMark";
import { Button, LinkButton } from "./Button";

export interface NavbarProps {
  activeRoute: "landing" | "cart";
  onOpenShareHelp?: () => void;
  onPrimaryAction?: () => void;
  primaryLabel: string;
  primaryHref?: string;
  itemCount?: number;
}

const NAV_LINK_CLASS =
  "rounded-[var(--radius-pill)] px-3 py-1.5 text-[13px] font-medium text-[var(--color-ink-2)] transition-[background-color,color] duration-150 hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)] cursor-pointer";

export function Navbar({
  activeRoute,
  onOpenShareHelp,
  onPrimaryAction,
  primaryLabel,
  primaryHref,
  itemCount,
}: NavbarProps) {
  const { canInstall, promptInstall } = usePwaInstall();

  const primaryBadge =
    typeof itemCount === "number" && itemCount > 0 ? (
      <span className="fig-mono ml-0.5 rounded-[var(--radius-pill)] bg-[var(--color-cotton)]/18 px-1.5 py-0.2 text-[11px] leading-tight">
        {itemCount}
      </span>
    ) : null;

  return (
    <header className="sticky top-0 z-40 w-full px-4 pt-3 sm:px-6">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        <Link
          href="/"
          className="shrink-0 rounded-[var(--radius-pill)] px-1 py-1"
          aria-label="OneCart home"
        >
          <Wordmark size="md" />
        </Link>

        <nav
          aria-label="Primary navigation"
          className="nav-pill-float hidden items-center gap-0.5 px-1.5 py-1 md:flex"
        >
          {activeRoute === "landing" ? (
            <>
              <a href="#how-it-works" className={NAV_LINK_CLASS}>
                How it works
              </a>
              <a href="#showcase" className={NAV_LINK_CLASS}>
                3D Stage
              </a>
              <a href="#pwa" className={NAV_LINK_CLASS}>
                PWA
              </a>
            </>
          ) : (
            <>
              <Link href="/" className={NAV_LINK_CLASS}>
                Landing
              </Link>
              <Link
                href="/cart"
                className={`${NAV_LINK_CLASS} bg-[var(--color-paper-2)] text-[var(--color-ink)]`}
              >
                Your Cart
              </Link>
            </>
          )}
          {onOpenShareHelp ? (
            <button
              type="button"
              suppressHydrationWarning
              onClick={onOpenShareHelp}
              className={NAV_LINK_CLASS}
            >
              How to share
            </button>
          ) : null}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {canInstall ? (
            <Button
              variant="soft"
              size="sm"
              pill
              leftIcon="download"
              onClick={() => void promptInstall()}
            >
              Install app
            </Button>
          ) : null}

          {primaryHref ? (
            <LinkButton
              href={primaryHref}
              variant="ink"
              size="sm"
              pill
              rightIcon="arrow-up-right"
            >
              {primaryLabel}
              {primaryBadge}
            </LinkButton>
          ) : onPrimaryAction ? (
            <Button
              variant="ink"
              size="sm"
              pill
              leftIcon="plus"
              onClick={onPrimaryAction}
            >
              {primaryLabel}
              {primaryBadge}
            </Button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
