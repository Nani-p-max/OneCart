"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ClipboardPaste, Loader2, Plus, RotateCw, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
} from "react";
import { addOrCheckDuplicate } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import type { CartItem, ResolvedProduct } from "@/lib/types";
import { extractUrlFromSharePayload } from "@/lib/url";
import { ProductThumbnail } from "./ProductThumbnail";
import { StoreBadge } from "./StoreBadge";

const QUICK_SIZES = ["XS", "S", "M", "L", "XL", "Free"];

interface PreviewState {
  status: "idle" | "resolving" | "ready" | "error";
  resolved: ResolvedProduct | null;
  resolvedFor: string;
}

export function QuickAddBar({
  onSaved,
}: {
  onSaved: (result: { item: CartItem; isDuplicate: boolean }) => void;
}) {
  const [input, setInput] = useState("");
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [showSizes, setShowSizes] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewState>({
    status: "idle",
    resolved: null,
    resolvedFor: "",
  });

  const shouldReduceMotion = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef<{
    value: string;
    promise: Promise<ResolvedProduct | null>;
  } | null>(null);

  const resolvePreview = useCallback(
    async (rawValue: string, options?: { force?: boolean }) => {
      const trimmed = rawValue.trim();
      const { extractedUrl } = extractUrlFromSharePayload({ text: trimmed });
      if (!extractedUrl) {
        abortRef.current?.abort();
        inFlightRef.current = null;
        setPreview({ status: "idle", resolved: null, resolvedFor: "" });
        return null;
      }

      if (!options?.force && inFlightRef.current?.value === trimmed) {
        return inFlightRef.current.promise;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setErrorMsg(null);
      setPreview({ status: "resolving", resolved: null, resolvedFor: trimmed });

      const entry: {
        value: string;
        promise: Promise<ResolvedProduct | null>;
      } = {
        value: trimmed,
        promise: Promise.resolve(null),
      };

      const promise = (async (): Promise<ResolvedProduct | null> => {
        try {
          const response = await fetch("/api/resolve", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: trimmed }),
            signal: controller.signal,
          });

          const data = (await response.json()) as
            | ResolvedProduct
            | { error?: string };

          if (!response.ok || !("canonicalUrl" in data)) {
            if (!controller.signal.aborted) {
              setPreview({
                status: "error",
                resolved: null,
                resolvedFor: trimmed,
              });
              setErrorMsg(
                ("error" in data && data.error) ||
                  "Could not read a valid http/https product link"
              );
            }
            return null;
          }

          if (!controller.signal.aborted) {
            setPreview({
              status: "ready",
              resolved: data,
              resolvedFor: trimmed,
            });
          }
          return data;
        } catch (err) {
          if (err instanceof DOMException && err.name === "AbortError") {
            return null;
          }
          if (!controller.signal.aborted) {
            setPreview({
              status: "error",
              resolved: null,
              resolvedFor: trimmed,
            });
          }
          return null;
        } finally {
          if (inFlightRef.current === entry) {
            inFlightRef.current = null;
          }
        }
      })();

      entry.promise = promise;
      inFlightRef.current = entry;
      return promise;
    },
    []
  );

  // Debounced auto-resolve when user types or edits a URL
  useEffect(() => {
    const trimmed = input.trim();
    if (!trimmed) {
      abortRef.current?.abort();
      inFlightRef.current = null;
      setPreview({ status: "idle", resolved: null, resolvedFor: "" });
      return;
    }

    if (trimmed === preview.resolvedFor && preview.status !== "idle") {
      return;
    }

    const { extractedUrl } = extractUrlFromSharePayload({ text: trimmed });
    if (!extractedUrl) {
      setPreview({ status: "idle", resolved: null, resolvedFor: "" });
      return;
    }

    const timer = setTimeout(() => {
      void resolvePreview(trimmed);
    }, 350);

    return () => clearTimeout(timer);
  }, [input, preview.resolvedFor, preview.status, resolvePreview]);

  const saveResolvedProduct = async (data: ResolvedProduct) => {
    const now = Date.now();
    const newItem: CartItem = {
      id: crypto.randomUUID(),
      rawUrl: data.rawUrl,
      canonicalUrl: data.canonicalUrl,
      storeId: data.storeId,
      storeName: data.storeName,
      storeDomain: data.storeDomain,
      title: data.title,
      brand: data.brand,
      imageUrl: data.imageUrl,
      images: data.images,
      priceAmount: data.priceAmount,
      originalPrice: data.originalPrice,
      currency: data.currency,
      size: selectedSize || data.size || undefined,
      availableSizes: data.availableSizes,
      color: data.color,
      category: data.category,
      status: "in_cart",
      description: data.description,
      rating: data.rating,
      reviewCount: data.reviewCount,
      availability: data.availability,
      highlights: data.highlights,
      specs: data.specs,
      detailsFetchedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    const result = await addOrCheckDuplicate(newItem);
    setInput("");
    setSelectedSize("");
    setShowSizes(false);
    setPreview({ status: "idle", resolved: null, resolvedFor: "" });
    onSaved({ item: result.saved, isDuplicate: result.isDuplicate });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) {
      setErrorMsg("Paste a product link first");
      inputRef.current?.focus();
      return;
    }

    setErrorMsg(null);
    setIsSaving(true);

    try {
      let data =
        preview.status === "ready" &&
        preview.resolved &&
        preview.resolvedFor === trimmed
          ? preview.resolved
          : null;

      if (!data) {
        data =
          inFlightRef.current?.value === trimmed
            ? await inFlightRef.current.promise
            : await resolvePreview(trimmed);
      }

      if (!data) {
        return;
      }

      await saveResolvedProduct(data);
    } catch {
      setErrorMsg("Network error while saving link");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasteEvent = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData("text")?.trim();
    if (!pasted) return;
    // Trigger immediate preview resolution on the resulting input value
    setTimeout(() => {
      const effectiveValue = inputRef.current?.value.trim() || pasted;
      const { extractedUrl } = extractUrlFromSharePayload({
        text: effectiveValue,
      });
      if (extractedUrl) {
        void resolvePreview(effectiveValue);
      }
    }, 0);
  };

  const handleClipboardButton = async () => {
    setErrorMsg(null);
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        const cleaned = text.trim();
        setInput(cleaned);
        await resolvePreview(cleaned);
      } else {
        setErrorMsg("Clipboard is empty");
        inputRef.current?.focus();
      }
    } catch {
      inputRef.current?.focus();
      setErrorMsg("Paste directly into the box (clipboard permission blocked)");
    }
  };

  const clearPreview = () => {
    abortRef.current?.abort();
    inFlightRef.current = null;
    setInput("");
    setErrorMsg(null);
    setPreview({ status: "idle", resolved: null, resolvedFor: "" });
  };

  const trimmedInput = input.trim();
  const hasValidInputUrl = Boolean(
    trimmedInput &&
      extractUrlFromSharePayload({ text: trimmedInput }).extractedUrl
  );
  const showErrorPreview = preview.status === "error" && hasValidInputUrl;

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="w-full space-y-2.5">
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <input
            id="quick-add-url"
            ref={inputRef}
            type="text"
            value={input}
            onPaste={handlePasteEvent}
            onChange={(e) => {
              setInput(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Paste a product link from any store"
            aria-label="Product link"
            suppressHydrationWarning
            style={{ borderRadius: "var(--radius-pill)" }}
            className="input-stock w-full rounded-full pl-4 pr-24 text-sm shadow-[var(--shadow-card)] transition-colors duration-150"
          />
          <button
            type="button"
            onClick={() => void handleClipboardButton()}
            disabled={isSaving}
            suppressHydrationWarning
            className="absolute right-1.5 top-1/2 inline-flex min-h-[32px] -translate-y-1/2 items-center gap-1 rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 text-xs font-medium text-[var(--color-ink-2)] transition-colors duration-150 hover:bg-[var(--color-paper-3)]"
          >
            <ClipboardPaste size={13} strokeWidth={1.5} />
            <span>Paste</span>
          </button>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          suppressHydrationWarning
          className="btn-pill-ink inline-flex shrink-0 items-center justify-center gap-1.5 px-6 text-sm disabled:opacity-60"
        >
          {isSaving ? (
            <>
              <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
              <span>Saving</span>
            </>
          ) : (
            <>
              <Plus size={16} strokeWidth={1.5} />
              <span>Save item</span>
            </>
          )}
        </button>
      </div>

      {/* Live Auto-Resolve Preview Card */}
      <AnimatePresence mode="wait">
        {(preview.status === "resolving" ||
          (preview.status === "ready" && preview.resolved) ||
          showErrorPreview) && (
          <motion.div
            key={preview.status}
            initial={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 10, scale: 0.985 }
            }
            animate={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -6, scale: 0.985 }
            }
            transition={
              shouldReduceMotion
                ? { duration: 0.12 }
                : { type: "spring", stiffness: 320, damping: 28, mass: 0.85 }
            }
            className="card-3d-slab rounded-[var(--radius-card)] p-3.5"
          >
            {preview.status === "resolving" && (
              <div className="flex items-center gap-2.5 text-xs text-[var(--color-muted)]">
                <Loader2
                  size={15}
                  strokeWidth={1.5}
                  className="animate-spin text-[var(--color-ink-2)]"
                />
                <span>Loading product image and details</span>
              </div>
            )}

            {preview.status === "ready" && preview.resolved && (
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <ProductThumbnail
                    imageUrl={preview.resolved.imageUrl}
                    title={preview.resolved.title}
                    storeName={preview.resolved.storeName}
                    category={preview.resolved.category}
                    className="h-16 w-16 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <StoreBadge
                        storeId={preview.resolved.storeId}
                        storeName={preview.resolved.storeName}
                      />
                      <button
                        type="button"
                        onClick={clearPreview}
                        aria-label="Clear preview"
                        className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] text-[var(--color-muted)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)]"
                      >
                        <X size={14} strokeWidth={1.5} />
                      </button>
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm font-medium leading-snug text-[var(--color-print)]">
                      {preview.resolved.title}
                    </p>
                    <p className="fig-mono mt-1 text-sm font-medium text-[var(--color-print)]">
                      {formatPrice(
                        preview.resolved.priceAmount,
                        preview.resolved.currency
                      )}
                    </p>
                    {(preview.resolved.fallbackUsed ||
                      !preview.resolved.imageUrl) && (
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-[var(--color-muted)]">
                          {preview.resolved.fallbackUsed
                            ? "Store limited preview. You can edit details after saving."
                            : "No preview image found."}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            void resolvePreview(input.trim(), { force: true })
                          }
                          className="inline-flex min-h-[28px] items-center gap-1 rounded-[var(--radius-input)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2.5 text-xs font-medium text-[var(--color-ink-2)] transition-colors duration-150 hover:bg-[var(--color-paper-3)]"
                        >
                          <RotateCw size={12} strokeWidth={1.5} />
                          <span>Retry</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {showErrorPreview && (
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-[var(--color-muted)]">
                  Could not load preview details for this link.
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      void resolvePreview(input.trim(), { force: true })
                    }
                    className="inline-flex min-h-[28px] items-center gap-1 rounded-[var(--radius-input)] border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-2.5 text-xs font-medium text-[var(--color-ink-2)] transition-colors duration-150 hover:bg-[var(--color-paper-3)]"
                  >
                    <RotateCw size={12} strokeWidth={1.5} />
                    <span>Retry</span>
                  </button>
                  <button
                    type="button"
                    onClick={clearPreview}
                    aria-label="Clear preview"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-[4px] text-[var(--color-muted)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)]"
                  >
                    <X size={14} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setShowSizes((s) => !s)}
          className="text-xs font-medium text-[var(--color-muted)] underline decoration-[var(--color-rule-2)] underline-offset-4 hover:text-[var(--color-ink)]"
        >
          {showSizes
            ? "Hide size"
            : selectedSize
              ? `Size: ${selectedSize}`
              : "+ Tag size"}
        </button>

        {showSizes && (
          <div className="flex flex-wrap items-center gap-1">
            {QUICK_SIZES.map((sz) => {
              const active = selectedSize === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(active ? "" : sz)}
                  className="rounded-[4px] border px-2 py-0.5 text-xs font-medium transition-colors duration-150"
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
        )}
      </div>

      {errorMsg && (
        <p role="alert" className="text-xs font-medium text-[var(--color-warn)]">
          {errorMsg}
        </p>
      )}
    </form>
  );
}
