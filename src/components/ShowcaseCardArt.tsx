"use client";

import type { JSX } from "react";

export type ShowcaseVariant = "shirt" | "lamp" | "sneaker" | "overshirt" | "tote";

export interface ShowcaseCardArtProps {
  variant: ShowcaseVariant;
  className?: string;
}

const BACKDROP_TINT: Record<ShowcaseVariant, string> = {
  shirt: "var(--color-tint-sky)",
  lamp: "var(--color-tint-apricot)",
  sneaker: "var(--color-tint-coral)",
  overshirt: "var(--color-tint-sage)",
  tote: "var(--color-tint-sage)",
};

const SUNBURST_ANGLES = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8);

/**
 * Architectural hairline product illustrations over pastel product-coded
 * backdrops with radial sunbursts for the empty-cart live showcase.
 * Colored strictly with CSS custom property tokens from :root.
 */
export function ShowcaseCardArt({
  variant,
  className = "",
}: ShowcaseCardArtProps): JSX.Element {
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-[var(--radius-input)] ${className}`}
      style={{
        backgroundColor: BACKDROP_TINT[variant],
        boxShadow: "inset 0 1px 0 var(--color-cotton)",
      }}
    >
      <svg
        viewBox="0 0 240 168"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="h-full w-full"
      >
        {/* Top specular rim highlight */}
        <line
          x1="12"
          y1="1.5"
          x2="228"
          y2="1.5"
          stroke="var(--color-cotton)"
          strokeWidth="1.5"
          opacity="0.85"
        />

        {/* Crisp radial sunburst behind the product silhouette */}
        <g stroke="var(--color-hairline)" strokeWidth="0.75" opacity="0.85">
          {SUNBURST_ANGLES.map((angle, idx) => (
            <line
              key={idx}
              x1={120 + Math.cos(angle) * 18}
              y1={84 + Math.sin(angle) * 18}
              x2={120 + Math.cos(angle) * 108}
              y2={84 + Math.sin(angle) * 108}
            />
          ))}
          <circle cx="120" cy="84" r="46" strokeDasharray="2 3" />
        </g>

        {variant === "shirt" && <LinenShirtArt />}
        {variant === "lamp" && <TaskLampArt />}
        {variant === "sneaker" && <SneakerArt />}
        {variant === "overshirt" && <OvershirtArt />}
        {variant === "tote" && <ToteArt />}
      </svg>
    </div>
  );
}

function LinenShirtArt(): JSX.Element {
  return (
    <g>
      {/* Shirt silhouette */}
      <path
        d="M96 30 L74 38 L52 62 L66 74 L78 62 L78 134 C94 139 146 139 162 134 L162 62 L174 74 L188 62 L166 38 L144 30 C136 37 104 37 96 30 Z"
        fill="var(--color-cotton)"
        stroke="var(--color-ink)"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {/* Spread collar */}
      <path
        d="M96 30 L108 46 L120 38 L132 46 L144 30"
        fill="var(--color-paper)"
        stroke="var(--color-ink)"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      {/* Placket */}
      <line
        x1="120"
        y1="38"
        x2="120"
        y2="136"
        stroke="var(--color-hairline-strong)"
        strokeWidth="1"
      />
      {/* Mother-of-pearl buttons + coral top accent */}
      <circle cx="120" cy="48" r="2" fill="var(--color-accent-2)" />
      <circle
        cx="120"
        cy="66"
        r="1.75"
        fill="var(--color-paper)"
        stroke="var(--color-ink-2)"
        strokeWidth="0.9"
      />
      <circle
        cx="120"
        cy="86"
        r="1.75"
        fill="var(--color-paper)"
        stroke="var(--color-ink-2)"
        strokeWidth="0.9"
      />
      <circle
        cx="120"
        cy="106"
        r="1.75"
        fill="var(--color-paper)"
        stroke="var(--color-ink-2)"
        strokeWidth="0.9"
      />
      {/* Chest patch pocket */}
      <path
        d="M132 62 H150 V80 L141 85 L132 80 Z"
        fill="var(--color-tint-sky)"
        stroke="var(--color-ink-2)"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {/* Linen weave ticks */}
      <line
        x1="88"
        y1="96"
        x2="104"
        y2="96"
        stroke="var(--color-hairline-strong)"
        strokeWidth="0.9"
      />
      <line
        x1="92"
        y1="102"
        x2="108"
        y2="102"
        stroke="var(--color-hairline-strong)"
        strokeWidth="0.9"
      />
    </g>
  );
}

function TaskLampArt(): JSX.Element {
  return (
    <g>
      {/* Asymmetric light beam cone */}
      <polygon
        points="146,54 196,138 110,138"
        fill="var(--color-cotton)"
        opacity="0.55"
      />
      <line
        x1="146"
        y1="54"
        x2="196"
        y2="138"
        stroke="var(--color-hairline-strong)"
        strokeWidth="0.75"
        strokeDasharray="3 3"
      />
      {/* Weighted die-cast base */}
      <rect
        x="62"
        y="128"
        width="54"
        height="8"
        rx="2"
        fill="var(--color-cotton)"
        stroke="var(--color-ink)"
        strokeWidth="1.25"
      />
      <rect
        x="78"
        y="122"
        width="22"
        height="6"
        rx="1.5"
        fill="var(--color-paper-3)"
        stroke="var(--color-ink)"
        strokeWidth="1.1"
      />
      {/* Lower articulated arm */}
      <line
        x1="89"
        y1="122"
        x2="72"
        y2="78"
        stroke="var(--color-ink)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Upper articulated arm */}
      <line
        x1="72"
        y1="78"
        x2="128"
        y2="46"
        stroke="var(--color-ink)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Pivot joints */}
      <circle
        cx="72"
        cy="78"
        r="4"
        fill="var(--color-cotton)"
        stroke="var(--color-ink)"
        strokeWidth="1.2"
      />
      <circle cx="72" cy="78" r="1.5" fill="var(--color-accent-2)" />
      <circle
        cx="128"
        cy="46"
        r="3.5"
        fill="var(--color-cotton)"
        stroke="var(--color-ink)"
        strokeWidth="1.2"
      />
      {/* Optical lamp head */}
      <path
        d="M128 46 L168 46 L164 56 L132 56 Z"
        fill="var(--color-cotton)"
        stroke="var(--color-ink)"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {/* Dimming rotary dial */}
      <circle cx="138" cy="43" r="2.2" fill="var(--color-accent-2)" />
    </g>
  );
}

function SneakerArt(): JSX.Element {
  return (
    <g>
      {/* Midsole / ENCAP wedge */}
      <path
        d="M46 116 L186 116 C192 116 194 126 186 128 L50 128 C44 128 42 120 46 116 Z"
        fill="var(--color-cotton)"
        stroke="var(--color-ink)"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {/* Outsole tread line */}
      <line
        x1="50"
        y1="128"
        x2="186"
        y2="128"
        stroke="var(--color-ink)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      {/* Upper suede & mesh body */}
      <path
        d="M52 116 L54 74 L74 68 L98 88 L128 70 L144 88 C164 92 184 102 186 116 Z"
        fill="var(--color-paper)"
        stroke="var(--color-ink)"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {/* Heel stabilizer clip */}
      <path
        d="M50 104 L68 104 L72 116 L48 116 Z"
        fill="var(--color-paper-3)"
        stroke="var(--color-ink-2)"
        strokeWidth="1"
      />
      {/* Toe cap overlay */}
      <path
        d="M148 94 C166 96 180 104 184 116 L142 116 Z"
        fill="var(--color-tint-coral)"
        stroke="var(--color-ink-2)"
        strokeWidth="1"
      />
      {/* Coral side emblem */}
      <path
        d="M98 110 L103 92 L111 110 L116 92"
        stroke="var(--color-accent-2)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Lace eyelets */}
      <circle cx="116" cy="76" r="1.4" fill="var(--color-ink)" />
      <circle cx="124" cy="81" r="1.4" fill="var(--color-ink)" />
      <circle cx="132" cy="86" r="1.4" fill="var(--color-ink)" />
    </g>
  );
}

function OvershirtArt(): JSX.Element {
  return (
    <g>
      {/* Boxy overshirt silhouette */}
      <path
        d="M92 32 L64 42 L48 96 L64 100 L74 66 L74 134 H166 V66 L176 100 L192 96 L176 42 L148 32 C138 40 102 40 92 32 Z"
        fill="var(--color-cotton)"
        stroke="var(--color-ink)"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {/* Lapel collar */}
      <path
        d="M92 32 L106 50 L120 40 L134 50 L148 32"
        fill="var(--color-paper-2)"
        stroke="var(--color-ink)"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
      {/* Center placket */}
      <line
        x1="120"
        y1="40"
        x2="120"
        y2="134"
        stroke="var(--color-hairline-strong)"
        strokeWidth="1"
      />
      {/* Twin chest flap pockets */}
      <rect
        x="84"
        y="62"
        width="24"
        height="26"
        rx="1.5"
        fill="var(--color-paper)"
        stroke="var(--color-ink-2)"
        strokeWidth="1"
      />
      <path
        d="M84 62 H108 V69 L96 73 L84 69 Z"
        fill="var(--color-tint-sage)"
        stroke="var(--color-ink-2)"
        strokeWidth="1"
      />
      <rect
        x="132"
        y="62"
        width="24"
        height="26"
        rx="1.5"
        fill="var(--color-paper)"
        stroke="var(--color-ink-2)"
        strokeWidth="1"
      />
      <path
        d="M132 62 H156 V69 L144 73 L132 69 Z"
        fill="var(--color-tint-sage)"
        stroke="var(--color-ink-2)"
        strokeWidth="1"
      />
      {/* Tonal buttons + coral top button */}
      <circle cx="120" cy="52" r="2" fill="var(--color-accent-2)" />
      <circle cx="120" cy="76" r="1.75" fill="var(--color-ink-2)" />
      <circle cx="120" cy="100" r="1.75" fill="var(--color-ink-2)" />
      <circle cx="120" cy="122" r="1.75" fill="var(--color-ink-2)" />
    </g>
  );
}

function ToteArt(): JSX.Element {
  return (
    <g>
      {/* Twin arched shoulder straps */}
      <path
        d="M88 64 C88 30 152 30 152 64"
        fill="none"
        stroke="var(--color-ink)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M96 64 C96 38 144 38 144 64"
        fill="none"
        stroke="var(--color-ink-2)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      {/* Structured canvas body */}
      <path
        d="M66 64 H174 L166 134 C166 138 162 140 158 140 H82 C78 140 74 138 74 134 Z"
        fill="var(--color-cotton)"
        stroke="var(--color-ink)"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {/* Top collar trim */}
      <path
        d="M66 64 H174 L173 74 H67 Z"
        fill="var(--color-paper-2)"
        stroke="var(--color-ink)"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {/* Reinforced bottom boot */}
      <path
        d="M72 118 H168 L166 134 C166 138 162 140 158 140 H82 C78 140 74 138 74 134 Z"
        fill="var(--color-tint-sage)"
        stroke="var(--color-ink-2)"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      {/* Vertical harness straps */}
      <line
        x1="92"
        y1="64"
        x2="92"
        y2="138"
        stroke="var(--color-hairline-strong)"
        strokeWidth="1.2"
      />
      <line
        x1="148"
        y1="64"
        x2="148"
        y2="138"
        stroke="var(--color-hairline-strong)"
        strokeWidth="1.2"
      />
      {/* Front slip pocket */}
      <rect
        x="98"
        y="84"
        width="44"
        height="34"
        rx="2"
        fill="var(--color-paper)"
        stroke="var(--color-ink-2)"
        strokeWidth="1.1"
      />
      {/* Coral atelier tag */}
      <rect
        x="112"
        y="79"
        width="16"
        height="6"
        rx="1.5"
        fill="var(--color-accent-2)"
      />
    </g>
  );
}
