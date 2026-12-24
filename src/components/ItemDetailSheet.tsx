"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Copy,
  Loader2,
  Pencil,
  RefreshCw,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { deleteCartItem, updateCartItem } from "@/lib/db";
import { CATEGORY_LABELS, formatPrice } from "@/lib/format";
import type {
  CartItem,
  ItemCategory,
  ItemStatus,
  ResolvedProduct,
} from "@/lib/types";
import { isSafeHttpUrl } from "@/lib/url";
import { GrooveTabs } from "./GrooveTabs";
import { ProductThumbnail } from "./ProductThumbnail";
import { StoreBadge } from "./StoreBadge";

const STATUS_OPTIONS: Array<{ value: ItemStatus; label: string }> = [
  { value: "in_cart", label: "In cart" },
  { value: "saved", label: "Saved" },
  { value: "bought", label: "Bought" },
  { value: "dropped", label: "Dropped" },
];

export function ItemDetailSheet({
  item,
  onClose,
  onDeleted,
}: {
  item: CartItem | null;
  onClose: () => void;
  onDeleted: (deletedItem: CartItem) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [descExpanded, setDescExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  // Edit form fields
  const [title, setTitle] = useState("");
  const [priceStr, setPriceStr] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [category, setCategory] = useState<ItemCategory>("other");
  const [status, setStatus] = useState<ItemStatus>("in_cart");
  const [notes, setNotes] = useState("");

  const autoFetchedIdsRef = useRef<Set<string>>(new Set());
  const prevItemIdRef = useRef<string | null>(null);

  const syncFormFromItem = useCallback((source: CartItem) => {
    setTitle(source.title);
    setPriceStr(
      source.priceAmount !== undefined ? String(source.priceAmount) : ""
    );
    setCurrency(source.currency || "INR");
    setSize(source.size ?? "");
    setColor(source.color ?? "");
    setCategory(source.category);
    setStatus(source.status);
    setNotes(source.notes ?? "");
  }, []);

  const fetchLatestDetails = useCallback(async (target: CartItem) => {
    const targetUrl = target.canonicalUrl || target.rawUrl;
    if (!targetUrl || !isSafeHttpUrl(targetUrl)) return;

    setIsFetching(true);
    setFetchError(null);

    try {
      const response = await fetch("/api/resolve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl }),
      });

      const data = (await response.json()) as
        | ResolvedProduct
        | { error?: string };

      if (!response.ok || !("canonicalUrl" in data)) {
        setFetchError(
          ("error" in data && data.error) ||
            "Could not refresh details from store."
        );
        return;
      }

      const patch: Partial<Omit<CartItem, "id" | "createdAt">> = {
        detailsFetchedAt: Date.now(),
      };

      if (!data.fallbackUsed && data.title) {
        patch.title = data.title;
      }
      if (data.brand) patch.brand = data.brand;
      if (data.imageUrl) patch.imageUrl = data.imageUrl;
      if (data.images?.length) patch.images = data.images;
      if (data.priceAmount !== undefined) {
        patch.priceAmount = data.priceAmount;
        patch.currency = data.currency;
      }
      if (data.originalPrice !== undefined) {
        patch.originalPrice = data.originalPrice;
      }
      if (data.color) patch.color = data.color;
      if (!target.size && data.size) patch.size = data.size;
      if (data.availableSizes?.length) {
        patch.availableSizes = data.availableSizes;
      }
      if (data.description) patch.description = data.description;
      if (data.rating !== undefined) patch.rating = data.rating;
      if (data.reviewCount !== undefined) patch.reviewCount = data.reviewCount;
      if (data.availability) patch.availability = data.availability;
      if (data.highlights?.length) patch.highlights = data.highlights;
      if (data.specs?.length) patch.specs = data.specs;
      if (data.category && data.category !== "other") {
        patch.category = data.category;
      }

      await updateCartItem(target.id, patch);
    } catch {
      setFetchError("Network error while fetching product details.");
    } finally {
      setIsFetching(false);
    }
  }, []);

  // Reset UI state when opening a different item
  useEffect(() => {
    if (!item) {
      prevItemIdRef.current = null;
      setIsEditing(false);
      setIsFetching(false);
      setFetchError(null);
      return;
    }

    syncFormFromItem(item);

    if (prevItemIdRef.current !== item.id) {
      prevItemIdRef.current = item.id;
      setIsEditing(false);
      setActiveImageIdx(0);
      setDescExpanded(false);
      setCopied(false);
      setFetchError(null);

      if (
        !item.isSample &&
        !item.detailsFetchedAt &&
        !autoFetchedIdsRef.current.has(item.id)
      ) {
        autoFetchedIdsRef.current.add(item.id);
        void fetchLatestDetails(item);
      }
    }
  }, [item, syncFormFromItem, fetchLatestDetails]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isEditing) setIsEditing(false);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, isEditing, onClose]);

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!item) return;
    const parsedPrice = Number.parseFloat(priceStr);
    await updateCartItem(item.id, {
      title: title.trim() || item.title,
      priceAmount:
        Number.isFinite(parsedPrice) && parsedPrice > 0
          ? parsedPrice
          : undefined,
      currency,
      size: size.trim() || undefined,
      color: color.trim() || undefined,
      category,
      status,
      notes: notes.trim() || undefined,
    });
    setIsEditing(false);
  };

  const handleDelete = async () => {
    if (!item) return;
    const snapshot = { ...item };
    await deleteCartItem(item.id);
    onClose();
    onDeleted(snapshot);
  };

  const handleCopyUrl = async () => {
    if (!item) return;
    try {
      await navigator.clipboard.writeText(item.canonicalUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const safeHref =
    item && isSafeHttpUrl(item.canonicalUrl) ? item.canonicalUrl : undefined;

  const galleryImages = item
    ? (item.images?.length
        ? item.images
        : item.imageUrl
          ? [item.imageUrl]
          : []
      ).filter((u) => isSafeHttpUrl(u))
    : [];

  const activeImageUrl =
    galleryImages[activeImageIdx] ?? galleryImages[0] ?? item?.imageUrl;

  const discountPct =
    item &&
    item.priceAmount &&
    item.originalPrice &&
    item.originalPrice > item.priceAmount
      ? Math.round(
          ((item.originalPrice - item.priceAmount) / item.originalPrice) * 100
        )
      : null;

  const hasRichDetails = Boolean(
    item &&
      (item.specs?.length ||
        item.highlights?.length ||
        item.description ||
        item.rating !== undefined ||
        item.availableSizes?.length)
  );

  const isInStock = Boolean(
    item?.availability && /in stock/i.test(item.availability)
  );

  return (
    <AnimatePresence>
      {item && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-end sm:items-stretch"
          role="dialog"
          aria-modal="true"
          aria-label={`Details for ${item.title}`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[oklch(15%_0.01_40_/_0.35)]"
          />

          <motion.div
            initial={{ x: "100%", opacity: 0.8 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "100%", opacity: 0.8 }}
            transition={{ type: "spring", stiffness: 340, damping: 34 }}
            className="relative z-10 flex max-h-[92vh] w-full flex-col overflow-y-auto rounded-t-[var(--radius-groove)] border-l border-[var(--color-rule)] bg-[var(--color-paper)] p-5 sm:max-h-none sm:max-w-md sm:rounded-none sm:p-6"
          >
            {/* Header Bar */}
            <div className="flex items-center justify-between gap-2 border-b border-[var(--color-rule)] pb-3">
              <StoreBadge storeId={item.storeId} storeName={item.storeName} />
              <div className="flex items-center gap-1.5">
                {!item.isSample && (
                  <button
                    type="button"
                    onClick={() => void fetchLatestDetails(item)}
                    disabled={isFetching}
                    aria-label="Refresh product details"
                    title="Refresh product details"
                    className="btn-letterpress inline-flex min-h-[34px] w-8 items-center justify-center disabled:opacity-50"
                  >
                    <RefreshCw
                      size={14}
                      strokeWidth={1.5}
                      className={isFetching ? "animate-spin" : ""}
                    />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsEditing((prev) => !prev)}
                  aria-label={isEditing ? "Back to product view" : "Edit details"}
                  title={isEditing ? "Back to product view" : "Edit details"}
                  className="btn-letterpress inline-flex min-h-[34px] items-center gap-1 px-2.5 text-xs"
                >
                  <Pencil size={13} strokeWidth={1.5} />
                  <span>{isEditing ? "View" : "Edit"}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close item details"
                  className="btn-letterpress inline-flex min-h-[34px] w-8 items-center justify-center"
                >
                  <X size={16} strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {isEditing ? (
              <form
                onSubmit={(e) => void handleSave(e)}
                className="mt-4 flex flex-1 flex-col gap-4"
              >
                <div className="flex items-start gap-4">
                  <ProductThumbnail
                    imageUrl={item.imageUrl}
                    title={item.title}
                    storeName={item.storeName}
                    category={category}
                    className="h-20 w-20 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <label className="block text-xs font-medium text-[var(--color-muted)]">
                      Item title
                      <input
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="input-stock mt-1 w-full px-3 text-sm"
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[var(--color-muted)]">
                    Status
                  </span>
                  <GrooveTabs
                    layoutId="sheet-edit-status-groove"
                    options={STATUS_OPTIONS}
                    value={status}
                    onChange={setStatus}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-xs font-medium text-[var(--color-muted)]">
                    Price
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={priceStr}
                      onChange={(e) => setPriceStr(e.target.value)}
                      placeholder="2499"
                      className="input-stock fig-mono mt-1 w-full px-3 text-sm"
                    />
                  </label>

                  <label className="block text-xs font-medium text-[var(--color-muted)]">
                    Currency
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="input-stock mt-1 w-full px-3 text-sm"
                    >
                      <option value="INR">INR (₹)</option>
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                    </select>
                  </label>

                  <label className="block text-xs font-medium text-[var(--color-muted)]">
                    Size
                    <input
                      type="text"
                      value={size}
                      onChange={(e) => setSize(e.target.value)}
                      placeholder="M / UK 9"
                      className="input-stock mt-1 w-full px-3 text-sm"
                    />
                  </label>

                  <label className="block text-xs font-medium text-[var(--color-muted)]">
                    Color
                    <input
                      type="text"
                      value={color}
                      onChange={(e) => setColor(e.target.value)}
                      placeholder="Sky Blue"
                      className="input-stock mt-1 w-full px-3 text-sm"
                    />
                  </label>
                </div>

                <label className="block text-xs font-medium text-[var(--color-muted)]">
                  Category
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ItemCategory)}
                    className="input-stock mt-1 w-full px-3 text-sm"
                  >
                    {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
                      <option key={val} value={val}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-medium text-[var(--color-muted)]">
                  Notes
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Sizing note, coupon code, or occasion"
                    className="input-stock mt-1 w-full px-3 py-2 text-sm"
                  />
                </label>

                <div className="mt-auto flex items-center justify-between gap-3 border-t border-[var(--color-rule)] pt-4">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="btn-letterpress px-4 text-sm"
                  >
                    Cancel
                  </button>

                  <button type="submit" className="btn-ink px-5 text-sm">
                    Save changes
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-4 flex flex-1 flex-col gap-5">
                {isFetching && (
                  <div className="flex items-center gap-2 rounded-[var(--radius-input)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 py-2 text-xs text-[var(--color-muted)]">
                    <Loader2 size={14} strokeWidth={1.5} className="animate-spin" />
                    <span>Fetching product details from {item.storeName}…</span>
                  </div>
                )}

                {fetchError && (
                  <div className="flex items-center justify-between gap-2 rounded-[var(--radius-input)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 py-2 text-xs text-[var(--color-muted)]">
                    <span>{fetchError}</span>
                    <button
                      type="button"
                      onClick={() => void fetchLatestDetails(item)}
                      className="font-medium text-[var(--color-print)] underline underline-offset-4"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {/* Product Image Gallery */}
                <div className="space-y-2">
                  <ProductThumbnail
                    imageUrl={activeImageUrl}
                    title={item.title}
                    storeName={item.storeName}
                    category={item.category}
                    fit="contain"
                    className="h-56 w-full bg-[var(--color-cotton)]"
                  />

                  {galleryImages.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {galleryImages.map((imgUrl, idx) => {
                        const active = idx === activeImageIdx;
                        return (
                          <button
                            key={imgUrl}
                            type="button"
                            onClick={() => setActiveImageIdx(idx)}
                            aria-label={`View product image ${idx + 1}`}
                            className="h-12 w-12 shrink-0 overflow-hidden rounded-[var(--radius-input)] border bg-[var(--color-cotton)] p-0.5 transition-colors duration-150"
                            style={{
                              borderColor: active
                                ? "var(--color-board)"
                                : "var(--color-rule)",
                            }}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={imgUrl}
                              alt={`${item.title} view ${idx + 1}`}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Product Identity, Price, Rating & Stock */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted)]">
                    {item.brand && (
                      <span className="font-medium text-[var(--color-ink-2)]">
                        {item.brand}
                      </span>
                    )}
                    <span className="rounded-[4px] bg-[var(--color-paper-2)] px-1.5 py-0.5">
                      {CATEGORY_LABELS[item.category]}
                    </span>
                  </div>

                  <h2 className="display-head text-lg leading-snug text-[var(--color-print)]">
                    {item.title}
                  </h2>

                  <div className="flex flex-wrap items-baseline gap-2.5 pt-0.5">
                    <span className="fig-mono text-2xl font-semibold text-[var(--color-print)]">
                      {formatPrice(item.priceAmount, item.currency)}
                    </span>
                    {discountPct !== null && item.originalPrice && (
                      <>
                        <span className="fig-mono text-sm text-[var(--color-muted)] line-through">
                          {formatPrice(item.originalPrice, item.currency)}
                        </span>
                        <span className="rounded-[4px] bg-[var(--color-paper-2)] px-1.5 py-0.5 text-xs font-semibold text-[var(--color-paid)]">
                          {discountPct}% off
                        </span>
                      </>
                    )}
                  </div>

                  {(item.rating !== undefined || item.availability) && (
                    <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
                      {item.rating !== undefined && (
                        <span className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--color-paper-2)] px-2 py-0.5 font-medium text-[var(--color-print)]">
                          <Star
                            size={13}
                            strokeWidth={1.5}
                            className="fill-current text-[var(--color-paid)]"
                          />
                          <span className="fig-mono">
                            {item.rating.toFixed(1)}
                          </span>
                          {item.reviewCount !== undefined && (
                            <span className="fig-mono text-[var(--color-muted)]">
                              ({item.reviewCount.toLocaleString()})
                            </span>
                          )}
                        </span>
                      )}

                      {item.availability && (
                        <span
                          className="rounded-[4px] px-2 py-0.5 font-medium"
                          style={{
                            backgroundColor: isInStock
                              ? "var(--color-ok-soft)"
                              : "var(--color-paper-2)",
                            color: isInStock
                              ? "var(--color-ok)"
                              : "var(--color-muted)",
                          }}
                        >
                          {item.availability}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* 1-Tap Cart Status */}
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[var(--color-muted)]">
                    Status
                  </span>
                  <GrooveTabs
                    layoutId="sheet-read-status-groove"
                    options={STATUS_OPTIONS}
                    value={item.status}
                    onChange={(nextStatus) => {
                      void updateCartItem(item.id, { status: nextStatus });
                    }}
                  />
                </div>

                {/* Fetched Variants (Color & Sizes) */}
                {(item.color || item.availableSizes?.length || item.size) && (
                  <div className="space-y-2.5 border-t border-[var(--color-rule)] pt-4">
                    {item.color && (
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[var(--color-muted)]">Color</span>
                        <span className="font-medium text-[var(--color-print)]">
                          {item.color}
                        </span>
                      </div>
                    )}

                    {item.availableSizes && item.availableSizes.length > 0 ? (
                      <div className="space-y-1.5">
                        <span className="block text-xs text-[var(--color-muted)]">
                          Available sizes
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {item.availableSizes.map((sz) => {
                            const active = item.size === sz;
                            return (
                              <button
                                key={sz}
                                type="button"
                                onClick={() =>
                                  void updateCartItem(item.id, {
                                    size: active ? undefined : sz,
                                  })
                                }
                                className="rounded-[4px] border px-2.5 py-1 text-xs font-medium transition-colors duration-150"
                                style={{
                                  borderColor: active
                                    ? "var(--color-board)"
                                    : "var(--color-rule-2)",
                                  backgroundColor: active
                                    ? "var(--color-board)"
                                    : "var(--color-cotton)",
                                  color: active
                                    ? "var(--color-board-type)"
                                    : "var(--color-ink-2)",
                                }}
                              >
                                {sz}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      item.size && (
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[var(--color-muted)]">Size</span>
                          <span className="font-medium text-[var(--color-print)]">
                            {item.size}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                )}

                {/* Product Specifications */}
                {item.specs && item.specs.length > 0 && (
                  <section className="space-y-2 border-t border-[var(--color-rule)] pt-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">
                      Product details
                    </h3>
                    <dl className="divide-y divide-[var(--color-rule)]">
                      {item.specs.map((spec) => (
                        <div
                          key={spec.label}
                          className="flex items-baseline justify-between gap-4 py-2 text-xs"
                        >
                          <dt className="shrink-0 text-[var(--color-muted)]">
                            {spec.label}
                          </dt>
                          <dd className="text-right font-medium text-[var(--color-print)]">
                            {spec.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                )}

                {/* Key Highlights */}
                {item.highlights && item.highlights.length > 0 && (
                  <section className="space-y-2 border-t border-[var(--color-rule)] pt-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">
                      Highlights
                    </h3>
                    <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--color-ink-2)]">
                      {item.highlights.map((bullet, idx) => (
                        <li key={idx}>{bullet}</li>
                      ))}
                    </ul>
                  </section>
                )}

                {/* About / Description */}
                {item.description && (
                  <section className="space-y-1.5 border-t border-[var(--color-rule)] pt-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted)]">
                      About
                    </h3>
                    <p
                      className={`text-xs leading-relaxed text-[var(--color-ink-2)] ${
                        descExpanded ? "" : "line-clamp-4"
                      }`}
                    >
                      {item.description}
                    </p>
                    {item.description.length > 240 && (
                      <button
                        type="button"
                        onClick={() => setDescExpanded((prev) => !prev)}
                        className="text-xs font-medium text-[var(--color-print)] underline underline-offset-4"
                      >
                        {descExpanded ? "Show less" : "Show more"}
                      </button>
                    )}
                  </section>
                )}

                {/* Saved Note */}
                {item.notes && (
                  <section className="cotton-stock rounded-[var(--radius-input)] p-3 text-xs">
                    <span className="block font-medium text-[var(--color-muted)]">
                      Your note
                    </span>
                    <p className="mt-1 text-[var(--color-print)]">
                      {item.notes}
                    </p>
                  </section>
                )}

                {/* Graceful Fallback Notice if Store Limited Details */}
                {!isFetching && !hasRichDetails && (
                  <div className="cotton-stock space-y-2.5 rounded-[var(--radius-input)] p-3.5 text-xs">
                    <p className="leading-relaxed text-[var(--color-ink-2)]">
                      {item.storeName} limited automatic product details for this
                      link. You can retry fetching or fill in custom details.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {!item.isSample && (
                        <button
                          type="button"
                          onClick={() => void fetchLatestDetails(item)}
                          className="btn-letterpress inline-flex min-h-[32px] items-center gap-1.5 px-3 text-xs"
                        >
                          <RefreshCw size={12} strokeWidth={1.5} />
                          <span>Retry fetch</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsEditing(true)}
                        className="btn-letterpress inline-flex min-h-[32px] items-center gap-1.5 px-3 text-xs"
                      >
                        <Pencil size={12} strokeWidth={1.5} />
                        <span>Edit manually</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Footer Action Bar */}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-rule)] pt-4">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleDelete()}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[var(--radius-input)] px-2.5 text-xs font-medium text-[var(--color-warn)] hover:bg-[var(--color-paper-2)]"
                    >
                      <Trash2 size={14} strokeWidth={1.5} />
                      <span>Delete</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopyUrl()}
                      className="btn-letterpress inline-flex min-h-[38px] items-center gap-1.5 px-3 text-xs"
                    >
                      {copied ? (
                        <>
                          <Check size={14} strokeWidth={1.5} />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy size={14} strokeWidth={1.5} />
                          <span>Copy link</span>
                        </>
                      )}
                    </button>
                  </div>

                  {safeHref && (
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-ink inline-flex min-h-[38px] items-center gap-1.5 px-4 text-xs"
                    >
                      <span>Open in {item.storeName}</span>
                      <ArrowUpRight size={14} strokeWidth={1.5} />
                    </a>
                  )}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
