"use client";

import { motion } from "framer-motion";
import type { JSX } from "react";

export interface OneCartMarkProps {
  className?: string;
  animated?: boolean;
  reducedMotion?: boolean;
}

const OUTER_PATH_D =
  "M 90.6 27.6 H 13.4 Q 8.6 27.6 9.8 32.3 L 18.6 66.9 Q 19.8 71.5 24.5 71.5 H 75.1 Q 79.8 71.5 81.0 66.9 L 94.1 13.4 Q 95.2 8.8 99.8 8.8 H 109.6";

export function OneCartMark({
  className,
  animated = false,
  reducedMotion = false,
}: OneCartMarkProps): JSX.Element {
  const shouldAnimate = animated && !reducedMotion;

  return (
    <svg
      viewBox="0 0 120 108"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {shouldAnimate ? (
        <>
          <motion.path
            d={OUTER_PATH_D}
            strokeWidth={5.2}
            initial={{ pathLength: 0, opacity: 0.4 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{
              pathLength: { duration: 0.46, ease: [0.22, 1, 0.36, 1] },
              opacity: { duration: 0.16, ease: "easeOut" },
            }}
          />

          <motion.g
            strokeWidth={4}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15, duration: 0.24, ease: "easeOut" }}
          >
            <line x1="12.7" y1="42.5" x2="86.9" y2="42.5" />
            <line x1="16.3" y1="56.9" x2="83.4" y2="56.9" />
            <line x1="29.1" y1="27.6" x2="35.0" y2="71.5" />
            <line x1="49.8" y1="27.6" x2="49.8" y2="71.5" />
            <line x1="70.4" y1="27.6" x2="64.5" y2="71.5" />
          </motion.g>

          <motion.g
            strokeWidth={5.2}
            style={{ transformOrigin: "50px 86px" }}
            initial={{ opacity: 0, scale: 0.78 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              delay: 0.19,
              type: "spring",
              stiffness: 320,
              damping: 24,
            }}
          >
            <line x1="34.7" y1="71.5" x2="26.7" y2="86.0" />
            <line x1="65.0" y1="71.5" x2="73.0" y2="86.0" />
            <line x1="30.2" y1="91.8" x2="69.4" y2="91.8" />
            <circle cx="23.65" cy="91.8" r="6.55" />
            <circle cx="75.95" cy="91.8" r="6.55" />
          </motion.g>
        </>
      ) : (
        <>
          <path d={OUTER_PATH_D} strokeWidth={5.2} />
          <g strokeWidth={4}>
            <line x1="12.7" y1="42.5" x2="86.9" y2="42.5" />
            <line x1="16.3" y1="56.9" x2="83.4" y2="56.9" />
            <line x1="29.1" y1="27.6" x2="35.0" y2="71.5" />
            <line x1="49.8" y1="27.6" x2="49.8" y2="71.5" />
            <line x1="70.4" y1="27.6" x2="64.5" y2="71.5" />
          </g>
          <g strokeWidth={5.2}>
            <line x1="34.7" y1="71.5" x2="26.7" y2="86.0" />
            <line x1="65.0" y1="71.5" x2="73.0" y2="86.0" />
            <line x1="30.2" y1="91.8" x2="69.4" y2="91.8" />
            <circle cx="23.65" cy="91.8" r="6.55" />
            <circle cx="75.95" cy="91.8" r="6.55" />
          </g>
        </>
      )}
    </svg>
  );
}

export interface OneCartLockupProps {
  className?: string;
  animated?: boolean;
  reducedMotion?: boolean;
  subtitle?: string;
}

export function OneCartLockup({
  className,
  animated = false,
  reducedMotion = false,
  subtitle,
}: OneCartLockupProps): JSX.Element {
  const shouldAnimate = animated && !reducedMotion;

  return (
    <div
      className={
        className
          ? `flex flex-col items-center text-[var(--color-ink)] ${className}`
          : "flex flex-col items-center text-[var(--color-ink)]"
      }
    >
      <OneCartMark
        className="h-24 w-28 sm:h-28 sm:w-32"
        animated={animated}
        reducedMotion={reducedMotion}
      />

      {shouldAnimate ? (
        <motion.span
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            delay: 0.24,
            duration: 0.3,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="display-head mt-3 text-[2.25rem] leading-none tracking-[-0.035em] text-[var(--color-ink)] sm:text-[2.65rem]"
        >
          OneCart
        </motion.span>
      ) : (
        <span className="display-head mt-3 text-[2.25rem] leading-none tracking-[-0.035em] text-[var(--color-ink)] sm:text-[2.65rem]">
          OneCart
        </span>
      )}

      {subtitle &&
        (shouldAnimate ? (
          <motion.span
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 0.36,
              duration: 0.26,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-2.5 text-xs font-medium tracking-wide text-[var(--color-muted)]"
          >
            {subtitle}
          </motion.span>
        ) : (
          <span className="mt-2.5 text-xs font-medium tracking-wide text-[var(--color-muted)]">
            {subtitle}
          </span>
        ))}
    </div>
  );
}
