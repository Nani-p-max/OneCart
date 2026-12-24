import Link from "next/link";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { Icon, type IconName, type IconSize } from "./Icon";

export type ButtonVariant =
  | "ink"
  | "coral"
  | "letterpress"
  | "soft"
  | "ghost"
  | "cinema"
  | "cinema-ghost";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface SharedButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  pill?: boolean;
  loading?: boolean;
  leftIcon?: IconName;
  rightIcon?: IconName;
  className?: string;
  children?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  ink: [
    "bg-[var(--color-board)] text-[var(--color-board-type)]",
    "shadow-[var(--cast-stock)]",
    "hover:not-disabled:-translate-y-px hover:not-disabled:shadow-[var(--cast-stock-lift)]",
    "active:not-disabled:translate-y-px active:not-disabled:scale-[0.985]",
  ].join(" "),
  coral: [
    "bg-[var(--color-accent-2)] text-[var(--color-board-type)]",
    "shadow-[var(--cast-stock)]",
    "hover:not-disabled:-translate-y-px hover:not-disabled:shadow-[var(--cast-stock-lift)]",
    "active:not-disabled:translate-y-px active:not-disabled:scale-[0.985]",
  ].join(" "),
  letterpress: [
    "bg-[var(--color-cotton)] [background-image:var(--tex-cotton)] text-[var(--color-print)]",
    "shadow-[var(--edge-stock),var(--cast-stock)]",
    "hover:not-disabled:-translate-y-px hover:not-disabled:shadow-[var(--edge-stock),var(--cast-stock-lift)]",
    "active:not-disabled:translate-y-px active:not-disabled:scale-[0.985]",
  ].join(" "),
  soft: [
    "bg-[var(--color-cotton)] text-[var(--color-print)]",
    "shadow-[var(--edge-stock),var(--cast-stock)]",
    "hover:not-disabled:-translate-y-px hover:not-disabled:shadow-[var(--edge-stock),var(--cast-stock-lift)]",
    "active:not-disabled:translate-y-px active:not-disabled:scale-[0.985]",
  ].join(" "),
  ghost: [
    "bg-transparent text-[var(--color-ink)]",
    "hover:not-disabled:bg-[var(--color-paper-2)]",
    "active:not-disabled:scale-[0.985]",
  ].join(" "),
  cinema: [
    "bg-[var(--color-cinema-ink)] text-[var(--color-cinema-void)]",
    "shadow-[var(--cast-stock)]",
    "hover:not-disabled:-translate-y-px hover:not-disabled:shadow-[var(--cast-stock-lift)]",
    "active:not-disabled:translate-y-px active:not-disabled:scale-[0.985]",
  ].join(" "),
  "cinema-ghost": [
    "bg-[var(--color-cinema-glass)] border border-[var(--color-cinema-line)] text-[var(--color-cinema-ink)]",
    "backdrop-blur-md",
    "hover:not-disabled:-translate-y-px",
    "active:not-disabled:translate-y-px active:not-disabled:scale-[0.985]",
  ].join(" "),
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[34px] px-3.5 text-[13px] gap-1.5",
  md: "min-h-[42px] px-4.5 text-sm gap-2",
  lg: "min-h-[48px] px-6 text-[15px] gap-2.5",
  icon: "h-9 w-9 min-h-[36px] min-w-[36px] p-0 justify-center",
};

const ICON_SIZE_MAP: Record<ButtonSize, IconSize> = {
  sm: "xs",
  md: "sm",
  lg: "md",
  icon: "sm",
};

function buildButtonClassName({
  variant = "ink",
  size = "md",
  pill = false,
  className,
}: Pick<SharedButtonProps, "variant" | "size" | "pill" | "className">) {
  return [
    "inline-flex items-center justify-center font-medium whitespace-nowrap select-none cursor-pointer",
    "transition-[transform,box-shadow,background-color,opacity] duration-150 ease-[var(--ease-out-quint)]",
    "disabled:opacity-50 disabled:cursor-not-allowed",
    pill ? "rounded-[var(--radius-pill)]" : "rounded-[var(--radius-stock)]",
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

function renderButtonContent({
  loading,
  leftIcon,
  rightIcon,
  size = "md",
  children,
}: Pick<
  SharedButtonProps,
  "loading" | "leftIcon" | "rightIcon" | "size" | "children"
>) {
  const iconSize = ICON_SIZE_MAP[size];
  return (
    <>
      {loading ? (
        <Icon name="loader" size={iconSize} className="animate-spin" />
      ) : leftIcon ? (
        <Icon name={leftIcon} size={iconSize} />
      ) : null}
      {children}
      {!loading && rightIcon ? <Icon name={rightIcon} size={iconSize} /> : null}
    </>
  );
}

export type ButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  keyof SharedButtonProps
> &
  SharedButtonProps;

export function Button({
  variant = "ink",
  size = "md",
  pill = false,
  loading = false,
  leftIcon,
  rightIcon,
  className,
  children,
  disabled,
  type = "button",
  suppressHydrationWarning = true,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      suppressHydrationWarning={suppressHydrationWarning}
      className={buildButtonClassName({ variant, size, pill, className })}
      {...rest}
    >
      {renderButtonContent({ loading, leftIcon, rightIcon, size, children })}
    </button>
  );
}

export type LinkButtonProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  keyof SharedButtonProps | "href"
> &
  SharedButtonProps & {
    href: string;
    external?: boolean;
  };

export function LinkButton({
  href,
  external = false,
  variant = "ink",
  size = "md",
  pill = false,
  loading = false,
  leftIcon,
  rightIcon,
  className,
  children,
  ...rest
}: LinkButtonProps) {
  const classes = buildButtonClassName({ variant, size, pill, className });
  const content = renderButtonContent({
    loading,
    leftIcon,
    rightIcon,
    size,
    children,
  });

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={classes}
        {...rest}
      >
        {content}
      </a>
    );
  }

  return (
    <Link href={href} className={classes} {...rest}>
      {content}
    </Link>
  );
}
