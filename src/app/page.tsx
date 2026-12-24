"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { AnimatePresence, motion } from "framer-motion";
import {
  Download,
  HelpCircle,
  Search,
  Share2,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { CartDeck3D } from "@/components/CartDeck3D";
import { GrooveTabs } from "@/components/GrooveTabs";
import { ItemDetailSheet } from "@/components/ItemDetailSheet";
import { ProductCard3D } from "@/components/ProductCard3D";
import { usePwaInstall } from "@/components/PwaRegistrar";
import { QuickAddBar } from "@/components/QuickAddBar";
import { clearAllItems, db, restoreCartItem } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { loadSampleItems } from "@/lib/sample-items";
import type { CartItem, ItemStatus } from "@/lib/types";

type StatusFilter = "all" | ItemStatus;
type SortMode = "newest" | "price_asc" | "store";

interface ToastState {
  id: string;
  message: string;
  undoItem?: CartItem;
}

export default function HomePage() {
  const allItems = useLiveQuery(
    () => db.items.orderBy("createdAt").reverse().toArray(),
    [],
    undefined
  );

  const { canInstall, promptInstall } = usePwaInstall();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [storeFilter, setStoreFilter] = useState<string>("all");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [inspectItemId, setInspectItemId] = useState<string | null>(null);
  const [showShareHelp, setShowShareHelp] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const items = useMemo(() => allItems ?? [], [allItems]);

  const inspectItem = useMemo(
    () =>
      inspectItemId
        ? (items.find((i) => i.id === inspectItemId) ?? null)
        : null,
    [inspectItemId, items]
  );

  const showToast = (message: string, undoItem?: CartItem) => {
    const id = String(Date.now());
    setToast({ id, message, undoItem });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 4500);
  };

  const counts = useMemo(() => {
    let in_cart = 0;
    let saved = 0;
    let bought = 0;
    for (const item of items) {
      if (item.status === "in_cart") in_cart++;
      else if (item.status === "saved") saved++;
      else if (item.status === "bought") bought++;
    }
    return {
      all: items.filter((i) => i.status !== "dropped").length,
      in_cart,
      saved,
      bought,
    };
  }, [items]);

  const storeBreakdown = useMemo(() => {
    const map = new Map<string, { storeId: string; storeName: string; count: number }>();
    for (const item of items) {
      if (item.status === "dropped") continue;
      const existing = map.get(item.storeId);
      if (existing) existing.count++;
      else
        map.set(item.storeId, {
          storeId: item.storeId,
          storeName: item.storeName,
          count: 1,
        });
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [items]);

  const inCartTotals = useMemo(() => {
    const byCurrency = new Map<string, number>();
    for (const item of items) {
      if (item.status !== "in_cart" || !item.priceAmount) continue;
      const curr = item.currency || "INR";
      byCurrency.set(curr, (byCurrency.get(curr) ?? 0) + item.priceAmount);
    }
    return Array.from(byCurrency.entries());
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((item) => {
      if (statusFilter === "all") {
        if (item.status === "dropped") return false;
      } else if (item.status !== statusFilter) {
        return false;
      }

      if (storeFilter !== "all" && item.storeId !== storeFilter) {
        return false;
      }

      if (!q) return true;
      const haystack = [
        item.title,
        item.storeName,
        item.brand ?? "",
        item.category,
        item.size ?? "",
        item.color ?? "",
        item.notes ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    if (sortMode === "price_asc") {
      return [...list].sort(
        (a, b) => (a.priceAmount ?? Infinity) - (b.priceAmount ?? Infinity)
      );
    }
    if (sortMode === "store") {
      return [...list].sort((a, b) => a.storeName.localeCompare(b.storeName));
    }
    return list;
  }, [items, searchQuery, statusFilter, storeFilter, sortMode]);

  const hasSampleItems = items.some((item) => item.isSample);

  const deckItems = useMemo(
    () => items.filter((i) => i.status === "in_cart" || i.status === "saved"),
    [items]
  );

  return (
    <div className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)]">
      {/* Quiet Top Bar */}
      <header className="border-b border-[var(--color-rule)] bg-[var(--color-paper)]">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            {/* Simple flat layered-card mark */}
            <svg
              width="26"
              height="26"
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect
                width="64"
                height="64"
                rx="14"
                fill="var(--color-board)"
              />
              <rect
                x="18"
                y="14"
                width="28"
                height="8"
                rx="2"
                fill="var(--color-paper-3)"
              />
              <rect
                x="14"
                y="20"
                width="36"
                height="28"
                rx="4"
                fill="var(--color-cotton)"
              />
              <rect
                x="24"
                y="28"
                width="16"
                height="10"
                rx="2"
                fill="var(--color-accent-2)"
              />
            </svg>
            <span className="text-[17px] font-semibold tracking-tight text-[var(--color-ink)]">
              OneCart
            </span>
          </div>

          <div className="flex flex-1 items-center justify-end gap-2 sm:gap-3">
            <div className="relative w-full max-w-xs">
              <Search
                size={15}
                strokeWidth={1.5}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)]"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search shirt, Myntra, size"
                aria-label="Search saved items"
                suppressHydrationWarning
                className="input-stock min-h-[38px] w-full pl-9 pr-3 text-sm"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowShareHelp(true)}
              suppressHydrationWarning
              className="btn-letterpress inline-flex min-h-[38px] items-center gap-1.5 px-3 text-xs sm:text-sm"
            >
              <HelpCircle size={15} strokeWidth={1.5} />
              <span className="hidden sm:inline">How to share</span>
            </button>

            {canInstall && (
              <button
                type="button"
                onClick={() => void promptInstall()}
                className="btn-ink inline-flex min-h-[38px] items-center gap-1.5 px-3.5 text-xs sm:text-sm"
              >
                <Download size={15} strokeWidth={1.5} />
                <span>Install app</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">
        {/* Hero Workbench: Fits cleanly at 1280x800 */}
        <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="min-w-0 space-y-5 lg:col-span-5">
            <div className="space-y-2.5">
              <h1 className="display-head text-3xl leading-[1.06] text-[var(--color-ink)] sm:text-4xl lg:text-[42px]">
                Every store cart, kept in one place
              </h1>
              <p className="max-w-md text-[15px] leading-relaxed text-[var(--color-ink-2)]">
                Share or paste a product link from any shopping app and find it
                again in one search.
              </p>
            </div>

            <QuickAddBar
              onSaved={({ item, isDuplicate }) => {
                showToast(
                  isDuplicate
                    ? `Already saved from ${item.storeName}`
                    : `Saved ${item.title} from ${item.storeName}`
                );
              }}
            />

            {inCartTotals.length > 0 && (
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-t border-[var(--color-rule)] pt-4">
                <span className="text-xs font-medium text-[var(--color-muted)]">
                  In cart total
                </span>
                <div className="flex flex-wrap items-baseline gap-3">
                  {inCartTotals.map(([curr, total]) => (
                    <span
                      key={curr}
                      className="fig-mono text-xl font-medium text-[var(--color-ink)]"
                    >
                      {formatPrice(total, curr)}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="min-w-0 lg:col-span-7">
            <CartDeck3D
              items={deckItems}
              onInspect={(item) => setInspectItemId(item.id)}
              onLoadSample={() => void loadSampleItems()}
            />
          </div>
        </section>

        {/* Controls & Store Breakdown */}
        <section className="mt-8 space-y-4 border-t border-[var(--color-rule)] pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <GrooveTabs
              layoutId="main-status-groove"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: "all", label: "All", count: counts.all },
                { value: "in_cart", label: "In cart", count: counts.in_cart },
                { value: "saved", label: "Saved", count: counts.saved },
                { value: "bought", label: "Bought", count: counts.bought },
              ]}
            />

            <div className="flex flex-wrap items-center gap-2">
              {hasSampleItems && (
                <button
                  type="button"
                  onClick={() => void clearAllItems()}
                  className="btn-letterpress inline-flex min-h-[36px] items-center gap-1.5 px-3 text-xs text-[var(--color-muted)]"
                >
                  <Trash2 size={13} strokeWidth={1.5} />
                  <span>Clear sample items</span>
                </button>
              )}

              <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--color-muted)]">
                <span>Sort</span>
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  suppressHydrationWarning
                  className="input-stock min-h-[36px] px-2.5 text-xs text-[var(--color-ink)]"
                >
                  <option value="newest">Recently saved</option>
                  <option value="price_asc">Price: low to high</option>
                  <option value="store">Store</option>
                </select>
              </label>
            </div>
          </div>

          {storeBreakdown.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStoreFilter("all")}
                className="rounded-[var(--radius-input)] border px-2.5 py-1 text-xs font-medium transition-colors duration-150"
                style={{
                  borderColor:
                    storeFilter === "all"
                      ? "var(--color-board)"
                      : "var(--color-rule)",
                  backgroundColor:
                    storeFilter === "all"
                      ? "var(--color-board)"
                      : "var(--color-cotton)",
                  color:
                    storeFilter === "all"
                      ? "var(--color-board-type)"
                      : "var(--color-ink-2)",
                }}
              >
                All stores
              </button>

              {storeBreakdown.map((st) => {
                const active = storeFilter === st.storeId;
                return (
                  <button
                    key={st.storeId}
                    type="button"
                    onClick={() =>
                      setStoreFilter(active ? "all" : st.storeId)
                    }
                    className="inline-flex items-center gap-1.5 rounded-[var(--radius-input)] border px-2.5 py-1 text-xs font-medium transition-colors duration-150"
                    style={{
                      borderColor: active
                        ? "var(--color-board)"
                        : "var(--color-rule)",
                      backgroundColor: active
                        ? "var(--color-board)"
                        : "var(--color-cotton)",
                      color: active
                        ? "var(--color-board-type)"
                        : "var(--color-ink-2)",
                    }}
                  >
                    <span>{st.storeName}</span>
                    <span className="fig-mono opacity-75">{st.count}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Saved Items Grid */}
        <section className="mt-6">
          {allItems === undefined ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {[0, 1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-72 rounded-[var(--radius-card)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]"
                />
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="rounded-[var(--radius-card)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-8 text-center">
              <p className="text-sm font-medium text-[var(--color-ink)]">
                {items.length === 0
                  ? "No saved items yet"
                  : "No items match your current filter"}
              </p>
              <p className="mt-1 text-xs text-[var(--color-muted)]">
                {items.length === 0
                  ? "Paste any store URL above or share directly from your shopping app."
                  : "Try clearing the search box or switching back to All stores."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredItems.map((item, idx) => (
                <ProductCard3D
                  key={item.id}
                  item={item}
                  index={idx}
                  onInspect={(it) => setInspectItemId(it.id)}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Item Detail / Edit Drawer */}
      <ItemDetailSheet
        item={inspectItem}
        onClose={() => setInspectItemId(null)}
        onDeleted={(deleted) => {
          showToast(`Removed ${deleted.title}`, deleted);
        }}
      />

      {/* How to Share Modal */}
      <AnimatePresence>
        {showShareHelp && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="How to save items to OneCart"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowShareHelp(false)}
              className="fixed inset-0 bg-[oklch(15%_0.01_40_/_0.35)]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="cotton-stock relative z-10 w-full max-w-md rounded-[var(--radius-card)] p-6"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-base font-semibold text-[var(--color-print)]">
                  <Share2 size={18} strokeWidth={1.5} />
                  <span>Save from any app</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowShareHelp(false)}
                  aria-label="Close help"
                  className="btn-letterpress inline-flex min-h-[32px] w-8 items-center justify-center"
                >
                  <X size={15} strokeWidth={1.5} />
                </button>
              </div>

              <div className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--color-ink-2)]">
                <div>
                  <p className="font-medium text-[var(--color-print)]">
                    Android (Chrome / Edge)
                  </p>
                  <p className="text-xs text-[var(--color-muted)]">
                    Install OneCart to your home screen. Then tap Share inside
                    Amazon, Myntra, Flipkart, or Zara and pick OneCart from the
                    Android Share Sheet.
                  </p>
                </div>

                <div>
                  <p className="font-medium text-[var(--color-print)]">
                    iPhone & Desktop
                  </p>
                  <p className="text-xs text-[var(--color-muted)]">
                    Copy the product link in your shopping app or browser, open
                    OneCart, and tap Paste.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Feedback Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            className="fixed bottom-4 right-4 z-40 flex max-w-sm items-center gap-3 rounded-[var(--radius-stock)] bg-[var(--color-board)] px-4 py-3 text-sm text-[var(--color-board-type)] shadow-lg"
          >
            <span className="line-clamp-1 flex-1">{toast.message}</span>
            {toast.undoItem && (
              <button
                type="button"
                onClick={() => {
                  const itemToRestore = toast.undoItem!;
                  setToast(null);
                  void restoreCartItem(itemToRestore);
                }}
                className="font-medium text-[var(--color-accent)] underline underline-offset-4"
              >
                Undo
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
