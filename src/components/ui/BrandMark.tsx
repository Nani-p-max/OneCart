export interface BrandMarkProps {
  size?: number;
  className?: string;
}

export function BrandMark({ size = 26, className }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className ? `shrink-0 ${className}` : "shrink-0"}
      aria-hidden="true"
    >
      <rect
        x="6"
        y="3"
        width="17"
        height="17"
        rx="4"
        fill="var(--color-paper-3)"
      />
      <rect
        x="4"
        y="5.5"
        width="17"
        height="17"
        rx="4"
        fill="var(--color-cotton)"
        stroke="var(--color-paper-3)"
        strokeWidth="1"
      />
      <rect
        x="2.5"
        y="8"
        width="17.5"
        height="17.5"
        rx="4.5"
        fill="var(--color-board)"
      />
      <rect
        x="6"
        y="12"
        width="10.5"
        height="3"
        rx="1.5"
        fill="var(--color-accent-2)"
      />
    </svg>
  );
}

export type WordmarkSize = "sm" | "md" | "lg";

export interface WordmarkProps {
  size?: WordmarkSize;
  showMark?: boolean;
  className?: string;
}

const MARK_SIZE: Record<WordmarkSize, number> = {
  sm: 20,
  md: 26,
  lg: 32,
};

const TEXT_CLASS: Record<WordmarkSize, string> = {
  sm: "text-base",
  md: "text-lg",
  lg: "text-2xl",
};

export function Wordmark({
  size = "md",
  showMark = true,
  className,
}: WordmarkProps) {
  return (
    <span
      className={[
        "inline-flex items-center gap-2 select-none",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {showMark ? <BrandMark size={MARK_SIZE[size]} /> : null}
      <span
        className={[
          "display-head tracking-tight text-[var(--color-ink)]",
          TEXT_CLASS[size],
        ].join(" ")}
      >
        OneCart
      </span>
    </span>
  );
}
