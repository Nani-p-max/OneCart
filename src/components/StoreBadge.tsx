"use client";

import { Pill } from "@/components/ui";
import type { StoreId } from "@/lib/types";

const STORE_DOT_COLOR: Record<StoreId, string> = {
  amazon: "var(--color-ink)",
  flipkart: "var(--color-ink-2)",
  myntra: "var(--color-accent-2)",
  ajio: "var(--color-ink)",
  zara: "var(--color-ink)",
  hm: "var(--color-paid)",
  nykaa: "var(--color-accent-2)",
  meesho: "var(--color-ink-2)",
  shopify: "var(--color-ok)",
  other: "var(--color-muted)",
};

export function StoreBadge({
  storeId,
  storeName,
}: {
  storeId: StoreId;
  storeName: string;
}) {
  return (
    <Pill
      variant="outline"
      size="sm"
      dotColor={STORE_DOT_COLOR[storeId] ?? "var(--color-muted)"}
    >
      {storeName}
    </Pill>
  );
}
