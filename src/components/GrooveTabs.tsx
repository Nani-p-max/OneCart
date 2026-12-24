"use client";

import { motion } from "framer-motion";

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
  return (
    <div
      role="tablist"
      aria-label="Filter items by status"
      className="press-groove inline-flex flex-wrap items-center gap-1 p-1"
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
            className="relative z-10 inline-flex min-h-[34px] items-center gap-1.5 rounded-[var(--radius-stock)] px-3 py-1.5 text-sm font-medium transition-colors duration-150"
            style={{
              color: active ? "var(--color-print)" : "var(--color-muted)",
            }}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="cotton-stock absolute inset-0 -z-10 rounded-[var(--radius-stock)]"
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
    </div>
  );
}
