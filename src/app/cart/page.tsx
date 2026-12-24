"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import { CartStage3D } from "@/components/CartStage3D";
import { GrooveTabs } from "@/components/GrooveTabs";
import { ItemDetailSheet } from "@/components/ItemDetailSheet";
import { ProductCard3D } from "@/components/ProductCard3D";
import { QuickAddBar } from "@/components/QuickAddBar";
import {
  Button,
  Dialog,
  LinkButton,
  Navbar,
  SelectInput,
  Surface,
  TextInput,
} from "@/components/ui";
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

export default function CartPage() {
  const allItems = useLiveQuery(
    () => db.items.orderBy("createdAt").reverse().toArray(),
    [],
    undefined
  );

  const shouldReduceMotion = useReducedMotion();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [storeFilter, setStoreFilter] = useState<string>("all");
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [inspectItemId, setInspectItemId] = useState<string | null>(null);
  const [recentSavedId, setRecentSavedId] = useState<string | null>(null);
  const [showShareHelp, setShowShareHelp] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const recentSavedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  useEffect(() => {
    return () => {
      if (recentSavedTimerRef.current) {
        clearTimeout(recentSavedTimerRef.current);
      }
    };
  }, []);

  const triggerRecentSaved = (id: string) => {
    setRecentSavedId(id);
    if (recentSavedTimerRef.current) {
      clearTimeout(recentSavedTimerRef.current);
    }
    recentSavedTimerRef.current = setTimeout(() => {
      setRecentSavedId((curr) => (curr === id ? null : curr));
    }, 3200);
  };

  const focusQuickAdd = () => {
    const el = document.getElementById(
      "quick-add-url"
    ) as HTMLInputElement | null;
    if (!el) return;
    el.scrollIntoView({
      behavior: shouldReduceMotion ? "auto" : "smooth",
      block: "center",
    });
    setTimeout(
      () => {
        el.focus({ preventScroll: true });
      },
      shouldReduceMotion ? 0 : 260
    );
  };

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
    const map = new Map<
      string,
      { storeId: string; storeName: string; count: number }
    >();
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
      {/* Capture Workbench Header & Stage */}
      <section className="hero-atmosphere border-b border-[var(--color-rule)]">
        <Navbar
          activeRoute="cart"
          onOpenShareHelp={() => setShowShareHelp(true)}
          primaryLabel="Paste link"
          onPrimaryAction={focusQuickAdd}
          itemCount={counts.all}
        />

        <div className="mx-auto grid max-w-[1400px] grid-cols-1 items-center gap-8 px-4 pb-8 pt-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:pb-10 lg:pt-6">
          <div className="min-w-0 space-y-5 lg:col-span-5">
            <div className="space-y-2.5">
              <h1 className="display-head text-3xl leading-[1.05] tracking-[-0.035em] text-[var(--color-ink)] sm:text-4xl lg:text-[44px]">
                Your local cart
              </h1>
              <p className="max-w-md text-[15px] leading-relaxed text-[var(--color-ink-2)]">
                Paste any product link to resolve title, price, and store
                details directly into your browser.
              </p>
            </div>

            <QuickAddBar
              onSaved={({ item, isDuplicate }) => {
                triggerRecentSaved(item.id);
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
                  In cart
                </span>
                <div className="flex flex-wrap items-baseline gap-3">
                  {inCartTotals.map(([curr, total]) => (
                    <span
                      key={curr}
                      className="fig-mono text-xl font-medium tabular-nums text-[var(--color-ink)]"
                    >
                      {formatPrice(total, curr)}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="min-w-0 lg:col-span-7">
            <CartStage3D
              items={deckItems}
              onInspect={(item) => setInspectItemId(item.id)}
              onLoadSample={() => void loadSampleItems()}
              recentSavedId={recentSavedId}
            />
          </div>
        </div>
      </section>

      {/* Cart Controls & Product Grid */}
      <main
        id="cart"
        className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:py-12"
      >
        <section className="space-y-4">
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

            <div className="flex flex-wrap items-center gap-2.5">
              {inCartTotals.length > 0 && (
                <div className="inline-flex items-baseline gap-2 rounded-full border border-[var(--color-rule)] bg-[var(--color-cotton)] px-3.5 py-1.5">
                  <span className="text-xs font-medium text-[var(--color-muted)]">
                    In cart
                  </span>
                  {inCartTotals.map(([curr, total]) => (
                    <span
                      key={curr}
                      className="fig-mono text-sm font-medium tabular-nums text-[var(--color-ink)]"
                    >
                      {formatPrice(total, curr)}
                    </span>
                  ))}
                </div>
              )}

              <div className="w-full sm:w-56">
                <TextInput
                  type="search"
                  pill
                  leadingIcon="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search shirt, Myntra, size"
                  aria-label="Search saved items"
                  className="min-h-[38px] text-xs sm:text-sm"
                />
              </div>

              {hasSampleItems && (
                <Button
                  type="button"
                  variant="soft"
                  size="sm"
                  pill
                  leftIcon="trash"
                  onClick={() => void clearAllItems()}
                  className="text-[var(--color-muted)]"
                >
                  Clear sample items
                </Button>
              )}

              <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--color-muted)]">
                <span>Sort</span>
                <SelectInput
                  pill
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as SortMode)}
                  className="min-h-[38px] text-xs"
                >
                  <option value="newest">Recently saved</option>
                  <option value="price_asc">Price: low to high</option>
                  <option value="store">Store</option>
                </SelectInput>
              </label>
            </div>
          </div>

          {storeBreakdown.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                type="button"
                variant={storeFilter === "all" ? "ink" : "soft"}
                size="sm"
                pill
                onClick={() => setStoreFilter("all")}
              >
                All stores
              </Button>

              {storeBreakdown.map((st) => {
                const active = storeFilter === st.storeId;
                return (
                  <Button
                    key={st.storeId}
                    type="button"
                    variant={active ? "ink" : "soft"}
                    size="sm"
                    pill
                    onClick={() =>
                      setStoreFilter(active ? "all" : st.storeId)
                    }
                  >
                    <span>{st.storeName}</span>
                    <span className="fig-mono opacity-75">{st.count}</span>
                  </Button>
                );
              })}
            </div>
          )}
        </section>

        {/* Saved Items Grid */}
        <section className="mt-6">
          {allItems === undefined ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-7 lg:grid-cols-3 xl:grid-cols-4">
              {[0, 1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-80 rounded-[var(--radius-card)] border border-[var(--color-rule)] bg-[var(--color-paper-2)]"
                />
              ))}
            </div>
          ) : filteredItems.length === 0 ? (
            <Surface
              variant="slab"
              rounded="card"
              className="mx-auto max-w-md p-8 text-center"
            >
              <p className="text-sm font-medium text-[var(--color-ink)]">
                {items.length === 0
                  ? "No saved items yet"
                  : "No items match your current filter"}
              </p>
              <p className="mt-1.5 text-xs text-[var(--color-muted)]">
                {items.length === 0
                  ? "Paste any store URL above or load a sample cart to explore the 3D workbench."
                  : "Try clearing the search box or switching back to All stores."}
              </p>
              {items.length === 0 && (
                <Button
                  type="button"
                  variant="ink"
                  size="md"
                  pill
                  onClick={() => void loadSampleItems()}
                  className="mt-5"
                >
                  Load 5 sample items
                </Button>
              )}
            </Surface>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-7 lg:grid-cols-3 xl:grid-cols-4">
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

      {/* Quiet Workbench Footer */}
      <footer className="border-t border-[var(--color-rule)] bg-[var(--color-paper)]">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-[var(--color-muted)] sm:px-6">
          <div className="flex items-center gap-3">
            <span className="font-medium text-[var(--color-ink)]">
              OneCart
            </span>
            <span>Stored locally in your browser</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <LinkButton href="/" variant="soft" size="sm" pill>
              Landing
            </LinkButton>
            <Button
              type="button"
              variant="soft"
              size="sm"
              pill
              onClick={() => setShowShareHelp(true)}
            >
              How to share
            </Button>
          </div>
        </div>
      </footer>

      {/* Item Detail / Edit Drawer */}
      <ItemDetailSheet
        item={inspectItem}
        onClose={() => setInspectItemId(null)}
        onDeleted={(deleted) => {
          showToast(`Removed ${deleted.title}`, deleted);
        }}
      />

      {/* How to Share Modal */}
      <Dialog
        open={showShareHelp}
        onClose={() => setShowShareHelp(false)}
        title="Save from any app"
        icon="share"
      >
        <div className="space-y-3 text-sm leading-relaxed text-[var(--color-ink-2)]">
          <Surface variant="plain" rounded="card" className="space-y-1 p-3">
            <p className="font-medium text-[var(--color-print)]">
              Android (Chrome / Edge)
            </p>
            <p className="text-xs text-[var(--color-muted)]">
              Install OneCart to your home screen. Then tap Share inside
              Amazon, Myntra, Flipkart, or Zara and pick OneCart from the Android
              Share Sheet.
            </p>
          </Surface>

          <Surface variant="plain" rounded="card" className="space-y-1 p-3">
            <p className="font-medium text-[var(--color-print)]">
              iPhone & Desktop
            </p>
            <p className="text-xs text-[var(--color-muted)]">
              Copy the product link in your shopping app or browser, open
              OneCart, and tap Paste.
            </p>
          </Surface>
        </div>
      </Dialog>

      {/* Feedback Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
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
