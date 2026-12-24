"use client";

import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import { Icon, type IconName } from "./Icon";

export interface TextInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "className"> {
  pill?: boolean;
  leadingIcon?: IconName;
  trailingSlot?: ReactNode;
  className?: string;
  wrapperClassName?: string;
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(
  function TextInput(
    {
      pill = false,
      leadingIcon,
      trailingSlot,
      className,
      wrapperClassName,
      suppressHydrationWarning = true,
      ...rest
    },
    ref
  ) {
    const radiusClass = pill
      ? "rounded-[var(--radius-pill)]"
      : "rounded-[var(--radius-input)]";

    const inputEl = (
      <input
        ref={ref}
        suppressHydrationWarning={suppressHydrationWarning}
        className={[
          "input-stock w-full text-sm transition-[border-color,box-shadow] duration-150",
          "placeholder:text-[var(--color-muted)]",
          radiusClass,
          leadingIcon ? "pl-10" : "pl-3.5",
          trailingSlot ? "pr-11" : "pr-3.5",
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        {...rest}
      />
    );

    if (!leadingIcon && !trailingSlot) {
      return inputEl;
    }

    return (
      <div
        className={["relative flex items-center", wrapperClassName]
          .filter(Boolean)
          .join(" ")}
      >
        {leadingIcon ? (
          <Icon
            name={leadingIcon}
            size="sm"
            className="pointer-events-none absolute left-3.5 text-[var(--color-muted)]"
          />
        ) : null}
        {inputEl}
        {trailingSlot ? (
          <div className="absolute right-1.5 flex items-center">
            {trailingSlot}
          </div>
        ) : null}
      </div>
    );
  }
);

export interface SelectInputProps
  extends SelectHTMLAttributes<HTMLSelectElement> {
  pill?: boolean;
}

export function SelectInput({
  pill = false,
  className,
  suppressHydrationWarning = true,
  children,
  ...rest
}: SelectInputProps) {
  return (
    <select
      suppressHydrationWarning={suppressHydrationWarning}
      className={[
        "input-stock px-3.5 text-sm cursor-pointer",
        "transition-[border-color,box-shadow] duration-150",
        pill ? "rounded-[var(--radius-pill)]" : "rounded-[var(--radius-input)]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {children}
    </select>
  );
}
