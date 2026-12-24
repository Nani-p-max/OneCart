import type { HTMLAttributes } from "react";

export type SurfaceVariant =
  | "cotton"
  | "slab"
  | "groove"
  | "atmosphere"
  | "cta"
  | "plain";

export type SurfaceRounded = "card" | "groove" | "pill" | "3xl";

export interface SurfaceProps extends HTMLAttributes<HTMLDivElement> {
  variant?: SurfaceVariant;
  rounded?: SurfaceRounded;
}

const VARIANT_CLASSES: Record<SurfaceVariant, string> = {
  cotton: "cotton-stock",
  slab: "card-3d-slab",
  groove: "press-groove",
  atmosphere: "hero-atmosphere",
  cta: "cta-atmosphere",
  plain: "bg-[var(--color-paper)] border border-[var(--color-rule)]",
};

const ROUNDED_CLASSES: Record<SurfaceRounded, string> = {
  card: "rounded-[var(--radius-card)]",
  groove: "rounded-[var(--radius-groove)]",
  pill: "rounded-[var(--radius-pill)]",
  "3xl": "rounded-3xl",
};

export function Surface({
  variant = "cotton",
  rounded = "card",
  className,
  children,
  ...rest
}: SurfaceProps) {
  return (
    <div
      className={[
        VARIANT_CLASSES[variant],
        ROUNDED_CLASSES[rounded],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </div>
  );
}
