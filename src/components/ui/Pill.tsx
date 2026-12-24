import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export type PillVariant =
  | "cotton"
  | "ink"
  | "coral"
  | "muted"
  | "outline"
  | "cinema";
export type PillSize = "sm" | "md";

export interface PillProps {
  variant?: PillVariant;
  size?: PillSize;
  icon?: IconName;
  dotColor?: string;
  className?: string;
  children?: ReactNode;
}

const VARIANT_CLASSES: Record<PillVariant, string> = {
  cotton:
    "bg-[var(--color-cotton)] text-[var(--color-print)] shadow-[var(--edge-stock)]",
  ink: "bg-[var(--color-board)] text-[var(--color-board-type)]",
  coral: "bg-[var(--color-accent-soft)] text-[var(--color-accent-2)]",
  muted: "bg-[var(--color-paper-2)] text-[var(--color-muted)]",
  outline:
    "bg-transparent text-[var(--color-ink-2)] border border-[var(--color-rule-2)]",
  cinema:
    "bg-[var(--color-cinema-glass)] border border-[var(--color-cinema-line)] text-[var(--color-cinema-ink)] backdrop-blur-md",
};

const SIZE_CLASSES: Record<PillSize, string> = {
  sm: "px-2.5 py-0.5 text-[11px] gap-1.5",
  md: "px-3 py-1 text-xs gap-1.5",
};

export function Pill({
  variant = "cotton",
  size = "md",
  icon,
  dotColor,
  className,
  children,
}: PillProps) {
  return (
    <span
      className={[
        "inline-flex items-center rounded-[var(--radius-pill)] font-medium whitespace-nowrap",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {dotColor ? (
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: dotColor }}
          aria-hidden="true"
        />
      ) : null}
      {icon ? <Icon name={icon} size={size === "sm" ? "xs" : "sm"} /> : null}
      {children}
    </span>
  );
}
