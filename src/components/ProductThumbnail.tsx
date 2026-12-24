"use client";

import {
  Footprints,
  Home,
  Laptop,
  Package,
  Shirt,
  Sparkles,
  Watch,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { ItemCategory } from "@/lib/types";
import { isSafeHttpUrl } from "@/lib/url";

function CategoryGlyph({ category }: { category: ItemCategory }) {
  const props = {
    size: 24,
    strokeWidth: 1.5,
    className: "text-[var(--color-muted)]",
  };
  switch (category) {
    case "clothing":
      return <Shirt {...props} />;
    case "footwear":
      return <Footprints {...props} />;
    case "electronics":
      return <Laptop {...props} />;
    case "accessories":
      return <Watch {...props} />;
    case "beauty":
      return <Sparkles {...props} />;
    case "home":
      return <Home {...props} />;
    default:
      return <Package {...props} />;
  }
}

export function ProductThumbnail({
  imageUrl,
  title,
  storeName,
  category,
  fit = "cover",
  borderless = false,
  className = "",
}: {
  imageUrl?: string;
  title: string;
  storeName: string;
  category: ItemCategory;
  fit?: "cover" | "contain";
  borderless?: boolean;
  className?: string;
}) {
  const [mode, setMode] = useState<"direct" | "proxy" | "fallback">("direct");

  useEffect(() => {
    setMode("direct");
  }, [imageUrl]);

  const isLocalRender = Boolean(
    imageUrl && /^\/products\/[a-z0-9-]+\.(jpg|png|webp)$/i.test(imageUrl)
  );
  const hasValidUrl = Boolean(
    imageUrl && (isLocalRender || isSafeHttpUrl(imageUrl))
  );
  const borderClass = borderless ? "" : "border border-[var(--color-rule)]";
  const fitClass = fit === "contain" ? "object-contain p-2" : "object-cover";

  if (hasValidUrl && mode !== "fallback" && imageUrl) {
    const src =
      isLocalRender || mode === "direct"
        ? imageUrl
        : `/api/image?url=${encodeURIComponent(imageUrl)}`;

    const advanceMode = () =>
      setMode((curr) =>
        isLocalRender || curr === "proxy" ? "fallback" : "proxy"
      );

    return (
      <div
        className={`relative overflow-hidden rounded-[var(--radius-input)] ${borderClass} bg-[var(--color-paper-2)] ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={(event) => {
            if (
              event.currentTarget.naturalWidth <= 2 &&
              event.currentTarget.naturalHeight <= 2
            ) {
              advanceMode();
            }
          }}
          onError={advanceMode}
          className={`h-full w-full ${fitClass}`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center gap-2 overflow-hidden rounded-[var(--radius-input)] ${borderClass} bg-[var(--color-paper-2)] p-4 text-center ${className}`}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-rule-2)] bg-[var(--color-cotton)]">
        <CategoryGlyph category={category} />
      </div>
      <span className="text-xs font-medium text-[var(--color-muted)]">
        {storeName}
      </span>
    </div>
  );
}
