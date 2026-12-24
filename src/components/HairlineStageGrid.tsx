"use client";

import { motion } from "framer-motion";
import type { JSX } from "react";
import type { StageFormation } from "./CartStage3D";

export interface OrbitAnchor {
  x: number;
  y: number;
  active: boolean;
}

export interface HairlineStageGridProps {
  formation: StageFormation;
  orbitAnchors: OrbitAnchor[];
  reducedMotion: boolean;
}

const SUNBURST_RAYS = Array.from({ length: 24 }, (_, idx) => (idx * Math.PI) / 12);

/**
 * Plane 0 (Z = -60px): Open-air circular architectural sunburst and 1px hairline
 * orbit reticle (no square box frame or coordinate HUD) that expands subtly in
 * Orbit mode. Colored strictly via CSS custom properties.
 */
export function HairlineStageGrid({
  formation,
  orbitAnchors,
  reducedMotion,
}: HairlineStageGridProps): JSX.Element {
  const cx = 240;
  const cy = 190;
  const isOrbit = formation === "orbit";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible"
      style={{
        transform: reducedMotion ? undefined : "translateZ(-60px)",
      }}
    >
      <motion.svg
        viewBox="0 0 480 380"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        animate={{
          scale: isOrbit ? 1.12 : 1,
        }}
        transition={
          reducedMotion
            ? { duration: 0.16 }
            : { type: "spring", stiffness: 220, damping: 26 }
        }
        className="h-[340px] w-[420px] sm:h-[380px] sm:w-[480px]"
      >
        {/* Open-air radial sunburst rays */}
        <g stroke="var(--color-hairline)" strokeWidth="0.75">
          {SUNBURST_RAYS.map((angle, idx) => (
            <line
              key={`ray-${idx}`}
              x1={cx + Math.cos(angle) * 32}
              y1={cy + Math.sin(angle) * 32}
              x2={cx + Math.cos(angle) * (idx % 2 === 0 ? 172 : 138)}
              y2={cy + Math.sin(angle) * (idx % 2 === 0 ? 172 : 138)}
            />
          ))}
        </g>

        {/* Concentric 1px hairline orbit reticles */}
        <circle
          cx={cx}
          cy={cy}
          r={isOrbit ? 164 : 148}
          stroke="var(--color-hairline)"
          strokeWidth="0.85"
          strokeDasharray="3 5"
        />
        <circle
          cx={cx}
          cy={cy}
          r="98"
          stroke="var(--color-hairline-strong)"
          strokeWidth="0.9"
        />
        <circle
          cx={cx}
          cy={cy}
          r="26"
          stroke="var(--color-hairline-strong)"
          strokeWidth="1"
        />
        <line
          x1={cx - 12}
          y1={cy}
          x2={cx + 12}
          y2={cy}
          stroke="var(--color-hairline-strong)"
          strokeWidth="1"
        />
        <line
          x1={cx}
          y1={cy - 12}
          x2={cx}
          y2={cy + 12}
          stroke="var(--color-hairline-strong)"
          strokeWidth="1"
        />

        {/* Dynamic hairline tether rays in Orbit mode */}
        {isOrbit &&
          orbitAnchors.map((anchor, idx) => {
            const targetX = cx + anchor.x * 1.15;
            const targetY = cy + anchor.y * 1.15;
            return (
              <g key={`tether-${idx}`}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={targetX}
                  y2={targetY}
                  stroke={
                    anchor.active
                      ? "var(--color-accent-2)"
                      : "var(--color-hairline-strong)"
                  }
                  strokeWidth={anchor.active ? "1.25" : "0.85"}
                  strokeDasharray={anchor.active ? undefined : "3 3"}
                />
                <circle
                  cx={targetX}
                  cy={targetY}
                  r={anchor.active ? "3.5" : "2.25"}
                  stroke={
                    anchor.active
                      ? "var(--color-accent-2)"
                      : "var(--color-hairline-strong)"
                  }
                  strokeWidth="1"
                />
              </g>
            );
          })}
      </motion.svg>
    </div>
  );
}
