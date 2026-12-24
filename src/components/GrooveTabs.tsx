"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Surface } from "@/components/ui";

export interface GrooveTabOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export function GrooveTabs<T extends string>({
  options,
  value,
  onChange,
  layoutId = "groove-pill",
}: {
  options: Array<GrooveTabOption<T>>;
  value: T;
  onChange: (next: T) => void;
  layoutId?: string;
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <Surface
      variant="groove"
      rounded="pill"
      role="tablist"
      aria-label="Filter items by status"
      className="inline-flex flex-wrap items-center gap-1 p-1"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className="relative z-10 inline-flex min-h-[36px] items-center gap-2 rounded-full px-3.5 py-1 text-sm font-medium transition-[color] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
            style={{
              color: active ? "var(--color-print)" : "var(--color-muted)",
            }}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 460, damping: 34, mass: 0.85 }
                }
                className="cotton-stock absolute inset-0 -z-10 rounded-full"
              />
            )}
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span className="fig-mono text-xs text-[var(--color-muted)]">
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </Surface>
  );
}
