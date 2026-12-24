"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { ProductThumbnail } from "@/components/ProductThumbnail";
import { StoreBadge } from "@/components/StoreBadge";
import {
  Button,
  Icon,
  LinkButton,
  Surface,
  TextInput,
} from "@/components/ui";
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
      <Surface variant="slab" rounded="card" className="w-full max-w-md p-6">
        {status === "resolving" && (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <Icon
              name="loader"
              size="lg"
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
            <LinkButton
              href="/cart"
              variant="ink"
              size="md"
              pill
              leftIcon="arrow-left"
            >
              Back to OneCart
            </LinkButton>
          </div>
        )}

        {status === "saved" && savedItem && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-ok)]">
                <Icon name="check-circle" size="sm" />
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
                    <Button
                      key={sz}
                      type="button"
                      variant={active ? "ink" : "soft"}
                      size="sm"
                      pill
                      onClick={() => void handleSizeTap(sz)}
                      className="min-h-[30px] px-3 text-xs"
                    >
                      {sz}
                    </Button>
                  );
                })}
              </div>
            </div>

            <label className="block space-y-1 text-xs font-medium text-[var(--color-muted)]">
              <span>Quick note</span>
              <TextInput
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                onBlur={() => void handleNoteBlur()}
                placeholder="Color, occasion, or coupon note"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {safeHref && (
                <LinkButton
                  href={safeHref}
                  external
                  variant="letterpress"
                  size="md"
                  pill
                  rightIcon="arrow-up-right"
                >
                  Open in {savedItem.storeName}
                </LinkButton>
              )}

              <LinkButton href="/cart" variant="ink" size="md" pill>
                View in OneCart
              </LinkButton>
            </div>
          </div>
        )}
      </Surface>
    </main>
  );
}

export default function SharePage() {
  return (
    <Suspense
      fallback={
        <main className="desk-stage flex min-h-screen items-center justify-center px-4">
          <Surface
            variant="slab"
            rounded="card"
            className="p-6 text-sm text-[var(--color-muted)]"
          >
            Loading shared item
          </Surface>
        </main>
      }
    >
      <ShareTargetContent />
    </Suspense>
  );
}
