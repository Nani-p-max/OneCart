"use client";

import { ArrowLeft, ArrowUpRight, CheckCircle2, Loader2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { OneCartMark } from "@/components/OneCartLogo";
import { ProductThumbnail } from "@/components/ProductThumbnail";
import { StoreBadge } from "@/components/StoreBadge";
import { addOrCheckDuplicate, updateCartItem } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import type { CartItem, ResolvedProduct } from "@/lib/types";
import { isSafeHttpUrl } from "@/lib/url";

const QUICK_SIZES = ["XS", "S", "M", "L", "XL", "Free"];

function ShareTargetContent() {
  const searchParams = useSearchParams();
  const titleParam = searchParams.get("title") ?? undefined;
  const textParam = searchParams.get("text") ?? undefined;
  const urlParam = searchParams.get("url") ?? undefined;

  const [status, setStatus] = useState<"resolving" | "saved" | "error">(
    "resolving"
  );
  const [savedItem, setSavedItem] = useState<CartItem | null>(null);
  const [isDuplicate, setIsDuplicate] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    const run = async () => {
      if (!urlParam && !textParam) {
        setStatus("error");
        setErrorMsg("No shared product link was received.");
        return;
      }

      try {
        const res = await fetch("/api/resolve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: titleParam,
            text: textParam,
            url: urlParam,
          }),
        });

        const data = (await res.json()) as
          | ResolvedProduct
          | { error?: string };

        if (!res.ok || !("canonicalUrl" in data)) {
          setStatus("error");
          setErrorMsg(
            ("error" in data && data.error) ||
              "Could not extract a valid product link."
          );
          return;
        }

        const now = Date.now();
        const item: CartItem = {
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
          size: data.size,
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

        const result = await addOrCheckDuplicate(item);
        setSavedItem(result.saved);
        setNotes(result.saved.notes ?? "");
        setIsDuplicate(result.isDuplicate);
        setStatus("saved");
      } catch {
        setStatus("error");
        setErrorMsg("Network error while saving shared item.");
      }
    };

    void run();
  }, [titleParam, textParam, urlParam]);

  const handleSizeTap = async (size: string) => {
    if (!savedItem) return;
    const nextSize = savedItem.size === size ? undefined : size;
    setSavedItem({ ...savedItem, size: nextSize });
    await updateCartItem(savedItem.id, { size: nextSize });
  };

  const handleNoteBlur = async () => {
    if (!savedItem) return;
    const cleaned = notes.trim() || undefined;
    setSavedItem({ ...savedItem, notes: cleaned });
    await updateCartItem(savedItem.id, { notes: cleaned });
  };

  const safeHref =
    savedItem && isSafeHttpUrl(savedItem.canonicalUrl)
      ? savedItem.canonicalUrl
      : undefined;

  return (
    <main className="desk-stage flex min-h-screen items-center justify-center px-4 py-8">
      <div className="cotton-stock w-full max-w-md rounded-[var(--radius-card)] p-6">
        <div className="mb-4 flex items-center gap-2 border-b border-[var(--color-rule)] pb-3">
          <OneCartMark className="h-5 w-5 shrink-0 text-[var(--color-ink)]" />
          <span className="text-sm font-semibold tracking-tight text-[var(--color-ink)]">
            OneCart
          </span>
        </div>
        {status === "resolving" && (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <Loader2
              size={24}
              strokeWidth={1.5}
              className="animate-spin text-[var(--color-muted)]"
            />
            <p className="text-sm font-medium text-[var(--color-print)]">
              Saving product to OneCart
            </p>
            <p className="text-xs text-[var(--color-muted)]">
              Unwrapping store link and reading details
            </p>
          </div>
        )}

        {status === "error" && (
          <div className="space-y-4">
            <h1 className="display-head text-xl text-[var(--color-print)]">
              Could not save link
            </h1>
            <p className="text-sm text-[var(--color-muted)]">{errorMsg}</p>
            <Link
              href="/"
              className="btn-ink inline-flex items-center gap-1.5 px-4 text-sm"
            >
              <ArrowLeft size={15} strokeWidth={1.5} />
              <span>Back to OneCart</span>
            </Link>
          </div>
        )}

        {status === "saved" && savedItem && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-ok)]">
                <CheckCircle2 size={17} strokeWidth={1.5} />
                <span>
                  {isDuplicate ? "Already in OneCart" : "Saved to OneCart"}
                </span>
              </div>
              <StoreBadge
                storeId={savedItem.storeId}
                storeName={savedItem.storeName}
              />
            </div>

            <div className="flex items-start gap-3.5 border-y border-[var(--color-rule)] py-4">
              <ProductThumbnail
                imageUrl={savedItem.imageUrl}
                title={savedItem.title}
                storeName={savedItem.storeName}
                category={savedItem.category}
                className="h-20 w-20 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <h1 className="line-clamp-2 text-base font-medium leading-snug text-[var(--color-print)]">
                  {savedItem.title}
                </h1>
                <p className="fig-mono mt-1.5 text-lg font-medium text-[var(--color-print)]">
                  {formatPrice(savedItem.priceAmount, savedItem.currency)}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-[var(--color-muted)]">
                Quick tag size (optional)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_SIZES.map((sz) => {
                  const active = savedItem.size === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => void handleSizeTap(sz)}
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

            <label className="block text-xs font-medium text-[var(--color-muted)]">
              Quick note
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                onBlur={() => void handleNoteBlur()}
                placeholder="Color, occasion, or coupon note"
                className="input-stock mt-1 w-full px-3 text-sm"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {safeHref && (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-letterpress inline-flex items-center gap-1.5 px-3.5 text-sm"
                >
                  <span>Open in {savedItem.storeName}</span>
                  <ArrowUpRight size={15} strokeWidth={1.5} />
                </a>
              )}

              <Link
                href="/"
                className="btn-ink inline-flex items-center gap-1.5 px-5 text-sm"
              >
                <span>View in OneCart</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default function SharePage() {
  return (
    <Suspense
      fallback={
        <main className="desk-stage flex min-h-screen items-center justify-center px-4">
          <div className="cotton-stock rounded-[var(--radius-card)] p-6 text-sm text-[var(--color-muted)]">
            Loading shared item
          </div>
        </main>
      }
    >
      <ShareTargetContent />
    </Suspense>
  );
}
