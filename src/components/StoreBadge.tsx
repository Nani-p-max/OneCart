"use client";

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
    <span
      className="inline-flex items-center gap-1.5 rounded-[var(--radius-input)] border border-[var(--color-rule)] bg-[var(--color-paper)] px-2 py-0.5 text-xs font-medium text-[var(--color-ink-2)]"
      style={{ letterSpacing: "0" }}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: STORE_DOT_COLOR[storeId] ?? "var(--color-muted)" }}
      />
      <span>{storeName}</span>
    </span>
  );
}
