"use client";

import type { JSX } from "react";
import { Button, LinkButton, Wordmark } from "@/components/ui";

export interface CinemaFooterProps {
  onOpenShareHelp: () => void;
}

export function CinemaFooter({
  onOpenShareHelp,
}: CinemaFooterProps): JSX.Element {
  return (
    <footer className="pointer-events-auto w-full px-4 pb-10 sm:px-8 sm:pb-12">
      <div className="mx-auto max-w-[1120px] rounded-3xl border border-[var(--color-cinema-line)] bg-[var(--color-cinema-card)] px-6 py-8 sm:px-10 sm:py-9">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <Wordmark
              size="lg"
              className="[&>span]:text-[var(--color-cinema-ink)]"
            />
            <p className="mt-2 text-sm text-[var(--color-cinema-muted)]">
              Every store. One quiet place.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-2.5"
          >
            <LinkButton href="/cart" variant="cinema-ghost" size="sm" pill>
              Your Cart
            </LinkButton>
            <LinkButton href="/share" variant="cinema-ghost" size="sm" pill>
              Quick Share
            </LinkButton>
            <Button
              type="button"
              variant="cinema-ghost"
              size="sm"
              pill
              onClick={onOpenShareHelp}
            >
              How to share
            </Button>
          </nav>
        </div>

        <div className="mt-7 border-t border-[var(--color-cinema-line)] pt-5">
          <p className="text-xs text-[var(--color-cinema-muted)]">
            Stored locally in your browser.
          </p>
        </div>
      </div>
    </footer>
  );
}
