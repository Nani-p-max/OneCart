import { NextResponse } from "next/server";
import { mergeResolved, parseProductHtml } from "@/lib/metadata";
import { SsrfBlockedError, safeFetchWithRedirects } from "@/lib/ssrf";
import { detectStore, inferCategory } from "@/lib/stores";
import type { ResolvedProduct } from "@/lib/types";
import {
  canonicalizeUrl,
  extractUrlFromSharePayload,
  titleFromUrlSlug,
} from "@/lib/url";

export async function POST(request: Request) {
  let body: { url?: string; text?: string; title?: string };
  try {
    body = (await request.json()) as {
      url?: string;
      text?: string;
      title?: string;
    };
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  const { extractedUrl, shareTitleHint } = extractUrlFromSharePayload(body);

  if (!extractedUrl) {
    return NextResponse.json(
      { error: "No valid http or https product URL found" },
      { status: 400 }
    );
  }

  try {
    let resolved: ResolvedProduct | null = null;
    let lastFinalUrl: URL | null = null;

    // Primary Safari macOS fetch
    try {
      const primaryFetch = await safeFetchWithRedirects(extractedUrl, {
        maxRedirects: 5,
        timeoutMs: 9000,
        maxBytes: 3 * 1024 * 1024,
      });
      lastFinalUrl = primaryFetch.finalUrl;

      if (
        primaryFetch.status >= 200 &&
        primaryFetch.status < 300 &&
        primaryFetch.html
      ) {
        resolved = parseProductHtml(
          primaryFetch.html,
          primaryFetch.finalUrl,
          extractedUrl,
          shareTitleHint
        );
      }
    } catch (primaryErr) {
      if (primaryErr instanceof SsrfBlockedError) {
        throw primaryErr;
      }
    }

    // Secondary WhatsApp preview bot fetch if primary was blocked, timed out, or missed fields
    if (
      !resolved ||
      resolved.fallbackUsed ||
      !resolved.imageUrl ||
      !resolved.priceAmount
    ) {
      try {
        const secondaryFetch = await safeFetchWithRedirects(extractedUrl, {
          maxRedirects: 5,
          timeoutMs: 9000,
          maxBytes: 3 * 1024 * 1024,
          userAgent: "WhatsApp/2.23.20.0",
        });
        lastFinalUrl = secondaryFetch.finalUrl;

        if (
          secondaryFetch.status >= 200 &&
          secondaryFetch.status < 300 &&
          secondaryFetch.html
        ) {
          const secondaryResolved = parseProductHtml(
            secondaryFetch.html,
            secondaryFetch.finalUrl,
            extractedUrl,
            shareTitleHint
          );
          resolved = resolved
            ? mergeResolved(resolved, secondaryResolved)
            : secondaryResolved;
        }
      } catch (secondaryErr) {
        if (secondaryErr instanceof SsrfBlockedError) {
          throw secondaryErr;
        }
      }
    }

    // Tertiary Twitterbot fetch if still missing title or image
    if (!resolved || resolved.fallbackUsed || !resolved.imageUrl) {
      try {
        const tertiaryFetch = await safeFetchWithRedirects(extractedUrl, {
          maxRedirects: 5,
          timeoutMs: 7000,
          maxBytes: 2 * 1024 * 1024,
          userAgent: "Twitterbot/1.0",
        });
        lastFinalUrl = tertiaryFetch.finalUrl;

        if (
          tertiaryFetch.status >= 200 &&
          tertiaryFetch.status < 300 &&
          tertiaryFetch.html
        ) {
          const tertiaryResolved = parseProductHtml(
            tertiaryFetch.html,
            tertiaryFetch.finalUrl,
            extractedUrl,
            shareTitleHint
          );
          resolved = resolved
            ? mergeResolved(resolved, tertiaryResolved)
            : tertiaryResolved;
        }
      } catch (tertiaryErr) {
        if (tertiaryErr instanceof SsrfBlockedError) {
          throw tertiaryErr;
        }
      }
    }

    if (resolved) {
      return NextResponse.json(resolved, { status: 200 });
    }

    const fallbackUrl = lastFinalUrl ?? new URL(extractedUrl);
    const store = detectStore(fallbackUrl);
    const title = shareTitleHint ?? titleFromUrlSlug(fallbackUrl);
    const defaultCurrency =
      fallbackUrl.hostname.endsWith(".in") ||
      /flipkart|myntra|ajio|nykaa|meesho/i.test(fallbackUrl.hostname)
        ? "INR"
        : "USD";

    return NextResponse.json(
      {
        rawUrl: extractedUrl,
        canonicalUrl: canonicalizeUrl(fallbackUrl.toString()),
        storeId: store.storeId,
        storeName: store.storeName,
        storeDomain: store.storeDomain,
        title,
        currency: defaultCurrency,
        category: inferCategory(title, fallbackUrl.pathname),
        fallbackUsed: true,
      },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof SsrfBlockedError) {
      return NextResponse.json(
        { error: "URL is not allowed" },
        { status: 400 }
      );
    }

    try {
      const parsed = new URL(extractedUrl);
      const store = detectStore(parsed);
      const title = shareTitleHint ?? titleFromUrlSlug(parsed);
      const defaultCurrency =
        parsed.hostname.endsWith(".in") ||
        /flipkart|myntra|ajio|nykaa|meesho/i.test(parsed.hostname)
          ? "INR"
          : "USD";

      return NextResponse.json(
        {
          rawUrl: extractedUrl,
          canonicalUrl: canonicalizeUrl(parsed.toString()),
          storeId: store.storeId,
          storeName: store.storeName,
          storeDomain: store.storeDomain,
          title,
          currency: defaultCurrency,
          category: inferCategory(title, parsed.pathname),
          fallbackUsed: true,
        },
        { status: 200 }
      );
    } catch {
      return NextResponse.json(
        { error: "Invalid product URL" },
        { status: 400 }
      );
    }
  }
}
