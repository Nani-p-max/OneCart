import * as cheerio from "cheerio";
import { detectStore, inferCategory } from "./stores";
import type { ProductSpec, ResolvedProduct } from "./types";
import { canonicalizeUrl, isSafeHttpUrl, titleFromUrlSlug } from "./url";

const BOT_WALL_PATTERNS = [
  /^access denied/i,
  /^robot check/i,
  /^just a moment/i,
  /^just a second/i,
  /^verifying your/i,
  /^403 forbidden/i,
  /^404\b/i,
  /^503\b/i,
  /^page not found/i,
  /^search engine\s*\|/i,
  /^attention required/i,
  /^are you a robot/i,
  /^captcha/i,
  /^pardon our interruption/i,
  /^something went wrong/i,
  /^amazon(\.[a-z.]+)?(\s*[:|-]\s*online shopping.*)?$/i,
  /^flipkart(\.[a-z.]+)?(\s*[:|-]\s*online shopping.*)?$/i,
  /^myntra(\.[a-z.]+)?(\s*[:|-]\s*online shopping.*)?$/i,
  /^ajio(\.[a-z.]+)?(\s*[:|-]\s*online shopping.*)?$/i,
  /^zara(\.[a-z.]+)?(\s*[:|-]\s*(official website|online shopping).*)?$/i,
  /^h&m(\.[a-z.]+)?(\s*[:|-]\s*online shopping.*)?$/i,
  /^nykaa(\.[a-z.]+)?(\s*[:|-]\s*online shopping.*)?$/i,
  /^meesho(\.[a-z.]+)?(\s*[:|-]\s*online shopping.*)?$/i,
  /^online shopping(\s+(site|india|for|store))?/i,
];

const PLACEHOLDER_PIXEL_REGEX =
  /grey-pixel|transparent-pixel|pixel\.gif|spacer\.gif|1x1\./i;

const HTTPS_UPGRADE_CDN_REGEX =
  /(assets\.myntassets\.com|rukminim?\d*\.flixcart\.com|m\.media-amazon\.com|images-na\.ssl-images-amazon\.com|images-static\.nykaa\.com|assets\.ajio\.com|image\.hm\.com|static\.zara\.net|images\.meesho\.com)/i;

const SKIP_SPEC_KEYS = new Set([
  "asin",
  "best sellers rank",
  "customer reviews",
  "date first available",
  "is discontinued by manufacturer",
]);

function cleanDetailText(
  raw: string | undefined,
  maxLen = 400
): string | undefined {
  if (!raw) return undefined;
  let text = raw;
  if (/[<>]/.test(text)) {
    text = cheerio.load(`<div>${text}</div>`)("div").text();
  }
  const normalized = text
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!normalized) return undefined;
  if (/^(n\/a|na|null|undefined|-+|none)$/i.test(normalized)) {
    return undefined;
  }
  if (normalized.length > maxLen) {
    return `${normalized.slice(0, maxLen - 1).trimEnd()}…`;
  }
  return normalized;
}

function addSpec(
  specs: ProductSpec[],
  seen: Set<string>,
  rawLabel: string | undefined,
  rawValue: string | undefined
): void {
  if (specs.length >= 16) return;
  const cleanedLabel = cleanDetailText(rawLabel, 60)
    ?.replace(/[:\s]+$/, "")
    .trim();
  const cleanedValue = cleanDetailText(rawValue, 160);
  if (!cleanedLabel || !cleanedValue) return;
  if (cleanedLabel.length < 2 || cleanedLabel.length > 45) return;
  if (cleanedValue.length < 1 || cleanedValue.length > 160) return;

  const key = cleanedLabel.toLowerCase();
  if (SKIP_SPEC_KEYS.has(key) || seen.has(key)) return;
  seen.add(key);
  specs.push({ label: cleanedLabel, value: cleanedValue });
}

function addHighlight(
  highlights: string[],
  seen: Set<string>,
  raw: string | undefined
): void {
  if (highlights.length >= 8) return;
  const cleaned = cleanDetailText(raw, 280);
  if (!cleaned || cleaned.length < 6 || cleaned.length > 280) return;
  if (
    /make sure this fits|see more product details|enter your model number/i.test(
      cleaned
    )
  ) {
    return;
  }
  const key = cleaned.toLowerCase();
  if (seen.has(key)) return;
  seen.add(key);
  highlights.push(cleaned);
}

function addImage(
  images: string[],
  seen: Set<string>,
  rawUrl: string | undefined,
  baseUrl: URL
): string | undefined {
  const normalized = normalizeImageUrl(rawUrl, baseUrl);
  if (!normalized) return undefined;
  if (!seen.has(normalized) && images.length < 6) {
    seen.add(normalized);
    images.push(normalized);
  }
  return normalized;
}

function normalizeAvailability(raw: string | undefined): string | undefined {
  const cleaned = cleanDetailText(raw, 100);
  if (!cleaned) return undefined;
  if (/in\s*stock/i.test(cleaned)) return "In Stock";
  if (/out\s*of\s*stock/i.test(cleaned)) return "Out of Stock";
  if (/pre[-\s]*order/i.test(cleaned)) return "Pre-Order";
  if (/limited\s*(stock|availability)/i.test(cleaned)) return "Limited Stock";
  if (/back\s*order/i.test(cleaned)) return "Backorder";
  if (cleaned.length <= 60) return cleaned;
  return undefined;
}

function parseCount(raw: string | number | undefined): number | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw >= 0 ? Math.round(raw) : undefined;
  }
  const match = String(raw).replace(/,/g, "").match(/\d+/);
  if (!match) return undefined;
  const num = Number.parseInt(match[0], 10);
  return Number.isFinite(num) && num >= 0 ? num : undefined;
}

function parseRating(raw: string | number | undefined): number | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw > 0 && raw <= 5
      ? Math.round(raw * 10) / 10
      : undefined;
  }
  const match = String(raw).match(/(\d+(?:\.\d+)?)/);
  if (!match) return undefined;
  const num = Number.parseFloat(match[1]);
  return Number.isFinite(num) && num > 0 && num <= 5
    ? Math.round(num * 10) / 10
    : undefined;
}

function normalizeSizeList(
  rawSizes: Array<string | undefined>,
  cap = 15
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const s of rawSizes) {
    const cleaned = cleanDetailText(s, 24);
    if (!cleaned || /^select/i.test(cleaned)) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
    if (out.length >= cap) break;
  }
  return out;
}

function isBotWallTitle(title: string | undefined): boolean {
  if (!title) return true;
  const trimmed = title.replace(/\u00a0/g, " ").trim();
  if (trimmed.length < 3) return true;
  return BOT_WALL_PATTERNS.some((re) => re.test(trimmed));
}

function cleanProductTitle(raw: string): string {
  return raw
    .replace(
      /\s*[-|:]\s*(Buy\s+.*?Online\s+at\s+)?(Myntra|Flipkart(\.com)?|Amazon(\.in|\.com)?|Ajio(\.com)?|Zara|H&M|Nykaa|Meesho).*$/i,
      ""
    )
    .replace(/\s+/g, " ")
    .trim();
}

function acceptProductTitle(raw: string | undefined): string | undefined {
  if (!raw || isBotWallTitle(raw)) return undefined;
  const cleaned = cleanProductTitle(raw);
  if (isBotWallTitle(cleaned)) return undefined;
  return cleaned;
}

function normalizeImageUrl(raw: string | undefined, baseUrl: URL): string | undefined {
  if (!raw) return undefined;
  let expanded = raw
    .replace(/\(\$height\)/g, "720")
    .replace(/\(\$width\)/g, "540")
    .replace(/\(\$qualityPercentage\)/g, "85")
    .trim();

  if (!expanded || /^data:/i.test(expanded) || PLACEHOLDER_PIXEL_REGEX.test(expanded)) {
    return undefined;
  }

  if (/^http:\/\//i.test(expanded) && HTTPS_UPGRADE_CDN_REGEX.test(expanded)) {
    expanded = `https://${expanded.slice(7)}`;
  }

  try {
    const abs = new URL(expanded, baseUrl).toString();
    if (PLACEHOLDER_PIXEL_REGEX.test(abs)) return undefined;
    return isSafeHttpUrl(abs) ? abs : undefined;
  } catch {
    return undefined;
  }
}

function extractBalancedJsonObject(
  text: string,
  startIndex: number
): string | null {
  if (text[startIndex] !== "{") return null;
  let depth = 0;
  let inString = false;
  let escape = false;

  for (let i = startIndex; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escape) {
        escape = false;
      } else if (ch === "\\") {
        escape = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0) {
        return text.slice(startIndex, i + 1);
      }
    }
  }

  return null;
}

export function parsePriceValue(
  raw: string | number | undefined,
  fallbackCurrency: string
): { priceAmount?: number; currency: string } {
  if (raw === undefined || raw === null) {
    return { currency: fallbackCurrency };
  }

  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw > 0
      ? { priceAmount: raw, currency: fallbackCurrency }
      : { currency: fallbackCurrency };
  }

  const str = String(raw).trim();
  let currency = fallbackCurrency;
  if (str.includes("₹") || /\b(rs\.?|inr)\b/i.test(str)) currency = "INR";
  else if (str.includes("$") || /\busd\b/i.test(str)) currency = "USD";
  else if (str.includes("€") || /\beur\b/i.test(str)) currency = "EUR";
  else if (str.includes("£") || /\bgbp\b/i.test(str)) currency = "GBP";

  const numericMatch = str.replace(/,/g, "").match(/\d+(\.\d{1,2})?/);
  if (!numericMatch) return { currency };

  const parsed = Number.parseFloat(numericMatch[0]);
  return Number.isFinite(parsed) && parsed > 0
    ? { priceAmount: parsed, currency }
    : { currency };
}

function extractProductFromJsonLd(node: unknown): Record<string, unknown> | null {
  if (!node || typeof node !== "object") return null;

  if (Array.isArray(node)) {
    for (const item of node) {
      const found = extractProductFromJsonLd(item);
      if (found) return found;
    }
    return null;
  }

  const obj = node as Record<string, unknown>;
  const typeVal = obj["@type"];
  const isProduct =
    typeVal === "Product" ||
    typeVal === "ProductGroup" ||
    (Array.isArray(typeVal) &&
      (typeVal.includes("Product") || typeVal.includes("ProductGroup")));

  if (isProduct) return obj;

  if (obj["@graph"]) {
    const found = extractProductFromJsonLd(obj["@graph"]);
    if (found) return found;
  }

  return null;
}

function resolveImageCandidate(
  candidate: unknown,
  baseUrl: URL
): string | undefined {
  let raw: string | undefined;
  if (typeof candidate === "string") {
    raw = candidate;
  } else if (Array.isArray(candidate) && candidate.length > 0) {
    for (const entry of candidate) {
      const resolved = resolveImageCandidate(entry, baseUrl);
      if (resolved) return resolved;
    }
    return undefined;
  } else if (candidate && typeof candidate === "object") {
    const obj = candidate as Record<string, unknown>;
    if (typeof obj.url === "string") raw = obj.url;
    else if (typeof obj.contentUrl === "string") raw = obj.contentUrl;
    else if (typeof obj.src === "string") raw = obj.src;
  }

  return normalizeImageUrl(raw, baseUrl);
}

const SKIP_NEXT_DATA_KEYS =
  /^(nav|navigation|menu|menus|header|footer|breadcrumb|breadcrumbs|facets|filters|similar|similarProducts|related|relatedProducts|recommendations|banners|suggestions|tabs|categories|categoryList)$/i;

function extractRawPriceField(val: unknown): string | number | undefined {
  if (typeof val === "string" || typeof val === "number") return val;
  if (val && typeof val === "object" && !Array.isArray(val)) {
    const o = val as Record<string, unknown>;
    const nested =
      o.discounted ??
      o.salePrice ??
      o.finalPrice ??
      o.sellingPrice ??
      o.value ??
      o.amount ??
      o.price ??
      o.mrp;
    if (typeof nested === "string" || typeof nested === "number") {
      return nested;
    }
  }
  return undefined;
}

function extractFromNextData(
  root: unknown,
  baseUrl: URL,
  fallbackCurrency: string
): {
  title?: string;
  brand?: string;
  imageUrl?: string;
  priceAmount?: number;
  originalPrice?: number;
  currency?: string;
  description?: string;
  color?: string;
  rating?: number;
  reviewCount?: number;
  availability?: string;
  availableSizes?: string[];
  highlights?: string[];
  specs?: ProductSpec[];
} | null {
  const MAX_DEPTH = 7;
  const MAX_NODES = 200;

  interface Candidate {
    score: number;
    title: string;
    brand?: string;
    imageUrl?: string;
    priceAmount?: number;
    originalPrice?: number;
    currency?: string;
    description?: string;
    color?: string;
    rating?: number;
    reviewCount?: number;
    availability?: string;
    availableSizes?: string[];
    highlights?: string[];
    specs?: ProductSpec[];
  }

  const queue: Array<{ node: unknown; depth: number }> = [
    { node: root, depth: 0 },
  ];
  let visited = 0;
  let best: Candidate | null = null;

  while (queue.length > 0 && visited < MAX_NODES) {
    const current = queue.shift()!;
    visited++;

    const { node, depth } = current;
    if (!node || typeof node !== "object") continue;

    if (Array.isArray(node)) {
      if (depth < MAX_DEPTH) {
        for (let i = 0; i < Math.min(node.length, 20); i++) {
          queue.push({ node: node[i], depth: depth + 1 });
        }
      }
      continue;
    }

    const obj = node as Record<string, unknown>;
    const looksLikeNavOrCategory =
      "children" in obj ||
      "subcategories" in obj ||
      "subCategories" in obj ||
      "menuItems" in obj ||
      "navItems" in obj ||
      (typeof obj.type === "string" &&
        /^(category|menu|nav|link|banner|collection|brand)$/i.test(obj.type));

    if (!looksLikeNavOrCategory) {
      const rawName = obj.name ?? obj.title;
      if (typeof rawName === "string") {
        const cleaned = acceptProductTitle(rawName);
        if (cleaned) {
          const rawPriceInput =
            obj.salePrice ?? obj.discountedPrice ?? obj.price;
          const rawPrice = extractRawPriceField(rawPriceInput);
          const priceParsed = parsePriceValue(rawPrice, fallbackCurrency);
          const candidateImg = resolveImageCandidate(
            obj.imageUrl ?? obj.image ?? obj.images,
            baseUrl
          );

          if (priceParsed.priceAmount || candidateImg) {
            let candidateBrand: string | undefined;
            if (typeof obj.brand === "string") {
              candidateBrand = obj.brand.trim() || undefined;
            } else if (
              obj.brand &&
              typeof obj.brand === "object" &&
              typeof (obj.brand as Record<string, unknown>).name === "string"
            ) {
              candidateBrand =
                ((obj.brand as Record<string, unknown>).name as string).trim() ||
                undefined;
            }

            const score =
              (priceParsed.priceAmount ? 2 : 0) + (candidateImg ? 1 : 0);

            if (!best || score > best.score) {
              const rawMrp = extractRawPriceField(
                obj.mrp ?? obj.originalPrice ?? obj.listPrice
              );
              const parsedMrp = parsePriceValue(
                rawMrp,
                priceParsed.currency ?? fallbackCurrency
              );
              const candidateOriginalPrice =
                parsedMrp.priceAmount &&
                priceParsed.priceAmount &&
                parsedMrp.priceAmount > priceParsed.priceAmount
                  ? parsedMrp.priceAmount
                  : undefined;

              const candidateDesc =
                typeof obj.description === "string"
                  ? cleanDetailText(obj.description, 600)
                  : undefined;
              const candidateColor =
                typeof obj.color === "string"
                  ? cleanDetailText(obj.color, 40)
                  : typeof obj.colour === "string"
                    ? cleanDetailText(obj.colour, 40)
                    : undefined;
              const candidateRating = parseRating(
                (obj.rating as string | number | undefined) ??
                  (obj.averageRating as string | number | undefined)
              );
              const candidateReviewCount = parseCount(
                (obj.reviewCount as string | number | undefined) ??
                  (obj.ratingCount as string | number | undefined)
              );
              const candidateAvailability =
                typeof obj.availability === "string"
                  ? normalizeAvailability(obj.availability)
                  : undefined;

              let candidateHighlights: string[] | undefined;
              if (Array.isArray(obj.highlights)) {
                const hList: string[] = [];
                const hSeen = new Set<string>();
                for (const h of obj.highlights) {
                  if (typeof h === "string") addHighlight(hList, hSeen, h);
                }
                if (hList.length > 0) candidateHighlights = hList;
              }

              let candidateSpecs: ProductSpec[] | undefined;
              const rawSpecsObj = obj.specs ?? obj.attributes;
              if (rawSpecsObj && typeof rawSpecsObj === "object") {
                const sList: ProductSpec[] = [];
                const sSeen = new Set<string>();
                if (Array.isArray(rawSpecsObj)) {
                  for (const entry of rawSpecsObj) {
                    if (entry && typeof entry === "object") {
                      const e = entry as Record<string, unknown>;
                      const lbl =
                        typeof e.name === "string"
                          ? e.name
                          : typeof e.key === "string"
                            ? e.key
                            : typeof e.label === "string"
                              ? e.label
                              : undefined;
                      const val =
                        typeof e.value === "string" || typeof e.value === "number"
                          ? String(e.value)
                          : undefined;
                      addSpec(sList, sSeen, lbl, val);
                    }
                  }
                } else {
                  for (const [k, v] of Object.entries(
                    rawSpecsObj as Record<string, unknown>
                  )) {
                    if (typeof v === "string" || typeof v === "number") {
                      addSpec(sList, sSeen, k, String(v));
                    }
                  }
                }
                if (sList.length > 0) candidateSpecs = sList;
              }

              let candidateSizes: string[] | undefined;
              if (Array.isArray(obj.sizes)) {
                const rawSizeStrings: Array<string | undefined> = obj.sizes.map(
                  (sz) => {
                    if (typeof sz === "string") return sz;
                    if (sz && typeof sz === "object") {
                      const sObj = sz as Record<string, unknown>;
                      return typeof sObj.label === "string"
                        ? sObj.label
                        : typeof sObj.name === "string"
                          ? sObj.name
                          : undefined;
                    }
                    return undefined;
                  }
                );
                const normalized = normalizeSizeList(rawSizeStrings);
                if (normalized.length > 0) candidateSizes = normalized;
              }

              best = {
                score,
                title: cleaned,
                brand: candidateBrand,
                imageUrl: candidateImg,
                priceAmount: priceParsed.priceAmount,
                originalPrice: candidateOriginalPrice,
                currency: priceParsed.currency,
                description: candidateDesc,
                color: candidateColor,
                rating: candidateRating,
                reviewCount: candidateReviewCount,
                availability: candidateAvailability,
                availableSizes: candidateSizes,
                highlights: candidateHighlights,
                specs: candidateSpecs,
              };
              if (score === 3) break;
            }
          }
        }
      }
    }

    if (depth < MAX_DEPTH) {
      for (const [key, val] of Object.entries(obj)) {
        if (SKIP_NEXT_DATA_KEYS.test(key)) continue;
        if (val && typeof val === "object") {
          queue.push({ node: val, depth: depth + 1 });
        }
      }
    }
  }

  return best;
}

export function parseProductHtml(
  html: string,
  finalUrl: URL,
  rawUrl: string,
  shareTitleHint?: string
): ResolvedProduct {
  const defaultCurrency =
    finalUrl.hostname.endsWith(".in") ||
    /flipkart|myntra|ajio|nykaa|meesho/i.test(finalUrl.hostname)
      ? "INR"
      : "USD";

  const store = detectStore(finalUrl, html);
  const canonicalUrl = canonicalizeUrl(finalUrl.toString());

  let title: string | undefined;
  let brand: string | undefined;
  let imageUrl: string | undefined;
  let priceAmount: number | undefined;
  let originalPrice: number | undefined;
  let currency = defaultCurrency;
  let description: string | undefined;
  let color: string | undefined;
  let size: string | undefined;
  let rating: number | undefined;
  let reviewCount: number | undefined;
  let availability: string | undefined;
  let availableSizes: string[] = [];
  const highlights: string[] = [];
  const seenHighlights = new Set<string>();
  const specs: ProductSpec[] = [];
  const seenSpecs = new Set<string>();
  const images: string[] = [];
  const seenImages = new Set<string>();

  if (html) {
    const $ = cheerio.load(html);

    // 1. Myntra window.__myx pdpData extractor
    if (store.storeId === "myntra" || html.includes("window.__myx")) {
      let myxJsonStr: string | null = null;
      $("script").each((_, el) => {
        if (myxJsonStr) return;
        const scriptText = $(el).text();
        if (!scriptText || !scriptText.includes("window.__myx")) return;
        const markerIdx = scriptText.indexOf("window.__myx");
        const eqIdx = scriptText.indexOf("=", markerIdx);
        if (eqIdx === -1) return;
        const braceIdx = scriptText.indexOf("{", eqIdx);
        if (braceIdx === -1) return;
        myxJsonStr = extractBalancedJsonObject(scriptText, braceIdx);
      });

      if (myxJsonStr) {
        try {
          const parsedMyx = JSON.parse(myxJsonStr) as {
            pdpData?: {
              name?: string;
              brand?: { name?: string };
              baseColour?: string;
              colour?: string;
              price?: { discounted?: number; mrp?: number };
              ratings?: { averageRating?: number; totalCount?: number };
              sizes?: Array<{ label?: string; available?: boolean }>;
              articleAttributes?: Record<string, string>;
              productDetails?: Array<{ title?: string; description?: string }>;
              media?: {
                albums?: Array<{ images?: Array<{ src?: string }> }>;
              };
            };
          };
          const pdp = parsedMyx.pdpData;
          if (pdp) {
            if (typeof pdp.name === "string") {
              title = acceptProductTitle(pdp.name);
            }
            if (typeof pdp.brand?.name === "string") {
              brand = pdp.brand.name.trim();
            }
            const pdpPrice = pdp.price?.discounted ?? pdp.price?.mrp;
            if (typeof pdpPrice === "number" && pdpPrice > 0) {
              priceAmount = pdpPrice;
              currency = "INR";
            }
            if (
              typeof pdp.price?.mrp === "number" &&
              priceAmount !== undefined &&
              pdp.price.mrp > priceAmount
            ) {
              originalPrice = pdp.price.mrp;
            }
            if (pdp.ratings) {
              rating = parseRating(pdp.ratings.averageRating) ?? rating;
              reviewCount = parseCount(pdp.ratings.totalCount) ?? reviewCount;
            }
            color =
              cleanDetailText(pdp.baseColour, 40) ??
              cleanDetailText(pdp.colour, 40) ??
              color;

            if (Array.isArray(pdp.sizes) && pdp.sizes.length > 0) {
              const availOnly = pdp.sizes
                .filter((s) => s.available !== false)
                .map((s) => s.label);
              const allLabels = pdp.sizes.map((s) => s.label);
              availableSizes = normalizeSizeList(
                availOnly.length > 0 ? availOnly : allLabels
              );
            }

            if (
              pdp.articleAttributes &&
              typeof pdp.articleAttributes === "object"
            ) {
              for (const [k, v] of Object.entries(pdp.articleAttributes)) {
                if (typeof v === "string" || typeof v === "number") {
                  addSpec(specs, seenSpecs, k, String(v));
                }
              }
            }

            if (Array.isArray(pdp.productDetails)) {
              for (const detail of pdp.productDetails) {
                const dTitle = cleanDetailText(detail.title, 60);
                const rawDesc = detail.description;
                if (!rawDesc) continue;

                if (dTitle && /material|care|size|fit|spec/i.test(dTitle)) {
                  const text = cleanDetailText(rawDesc, 160);
                  if (text) addSpec(specs, seenSpecs, dTitle, text);
                } else {
                  if (/<li/i.test(rawDesc)) {
                    const $d = cheerio.load(`<ul>${rawDesc}</ul>`);
                    $d("li").each((__, li) => {
                      addHighlight(highlights, seenHighlights, $d(li).text());
                    });
                  } else {
                    const cleaned = cleanDetailText(rawDesc, 600);
                    if (cleaned) {
                      if (!description) {
                        description = cleaned;
                      } else {
                        addHighlight(highlights, seenHighlights, cleaned);
                      }
                    }
                  }
                }
              }
            }

            const albumImages = pdp.media?.albums?.[0]?.images;
            if (Array.isArray(albumImages)) {
              for (const imgObj of albumImages) {
                const resolved = addImage(
                  images,
                  seenImages,
                  imgObj?.src,
                  finalUrl
                );
                if (!imageUrl && resolved) {
                  imageUrl = resolved;
                }
              }
            }
          }
        } catch {
          // Ignore malformed __myx JSON
        }
      }
    }

    // 2. JSON-LD Product / ProductGroup
    $('script[type="application/ld+json"]').each((_, el) => {
      if (
        title &&
        imageUrl &&
        priceAmount &&
        description &&
        specs.length > 0 &&
        rating !== undefined
      ) {
        return;
      }
      const rawJson = $(el).text();
      if (!rawJson) return;
      try {
        const parsed = JSON.parse(rawJson);
        const product = extractProductFromJsonLd(parsed);
        if (!product) return;

        const variants = Array.isArray(product.hasVariant)
          ? product.hasVariant.filter(
              (v): v is Record<string, unknown> =>
                Boolean(v) && typeof v === "object"
            )
          : [];
        const variant =
          variants[0] ??
          (product.hasVariant && typeof product.hasVariant === "object"
            ? (product.hasVariant as Record<string, unknown>)
            : null);

        if (!title && typeof product.name === "string") {
          title = acceptProductTitle(product.name);
        }

        if (!brand) {
          if (typeof product.brand === "string") brand = product.brand;
          else if (
            product.brand &&
            typeof product.brand === "object" &&
            typeof (product.brand as Record<string, unknown>).name === "string"
          ) {
            brand = (product.brand as Record<string, unknown>).name as string;
          }
        }

        if (!description && typeof product.description === "string") {
          description = cleanDetailText(product.description, 600);
        }

        if (!color) {
          if (typeof product.color === "string") {
            color = cleanDetailText(product.color, 40);
          } else if (
            Array.isArray(product.color) &&
            typeof product.color[0] === "string"
          ) {
            color = cleanDetailText(product.color[0], 40);
          }
        }

        if (typeof product.size === "string") {
          size = size ?? cleanDetailText(product.size, 24);
        } else if (Array.isArray(product.size) && availableSizes.length === 0) {
          availableSizes = normalizeSizeList(
            product.size.map((s) => (typeof s === "string" ? s : undefined))
          );
        }
        if (availableSizes.length === 0 && variants.length > 0) {
          const variantSizes = normalizeSizeList(
            variants.map((v) => (typeof v.size === "string" ? v.size : undefined))
          );
          if (variantSizes.length > 0) availableSizes = variantSizes;
        }

        if (typeof product.material === "string") {
          addSpec(specs, seenSpecs, "Material", product.material);
        }
        if (typeof product.pattern === "string") {
          addSpec(specs, seenSpecs, "Pattern", product.pattern);
        }
        if (typeof product.model === "string") {
          addSpec(specs, seenSpecs, "Model", product.model);
        }
        if (typeof product.weight === "string") {
          addSpec(specs, seenSpecs, "Weight", product.weight);
        } else if (product.weight && typeof product.weight === "object") {
          const w = product.weight as Record<string, unknown>;
          if (w.value !== undefined) {
            const unit = typeof w.unitCode === "string" ? ` ${w.unitCode}` : "";
            addSpec(specs, seenSpecs, "Weight", `${String(w.value)}${unit}`);
          }
        }
        if (
          product.audience &&
          typeof product.audience === "object" &&
          typeof (product.audience as Record<string, unknown>).suggestedGender ===
            "string"
        ) {
          addSpec(
            specs,
            seenSpecs,
            "Gender",
            (product.audience as Record<string, unknown>)
              .suggestedGender as string
          );
        }
        if (Array.isArray(product.additionalProperty)) {
          for (const prop of product.additionalProperty) {
            if (prop && typeof prop === "object") {
              const p = prop as Record<string, unknown>;
              if (
                typeof p.name === "string" &&
                (typeof p.value === "string" || typeof p.value === "number")
              ) {
                addSpec(specs, seenSpecs, p.name, String(p.value));
              }
            }
          }
        }

        if (
          product.aggregateRating &&
          typeof product.aggregateRating === "object"
        ) {
          const agg = product.aggregateRating as Record<string, unknown>;
          rating =
            rating ??
            parseRating(agg.ratingValue as string | number | undefined);
          reviewCount =
            reviewCount ??
            parseCount(
              (agg.reviewCount as string | number | undefined) ??
                (agg.ratingCount as string | number | undefined)
            );
        }

        const collectImagesFromCandidate = (candidate: unknown) => {
          if (typeof candidate === "string") {
            const resolved = addImage(images, seenImages, candidate, finalUrl);
            if (!imageUrl && resolved) imageUrl = resolved;
          } else if (Array.isArray(candidate)) {
            for (const entry of candidate) {
              const resolvedStr = resolveImageCandidate(entry, finalUrl);
              if (resolvedStr) {
                const resolved = addImage(
                  images,
                  seenImages,
                  resolvedStr,
                  finalUrl
                );
                if (!imageUrl && resolved) imageUrl = resolved;
              }
            }
          } else {
            const resolvedStr = resolveImageCandidate(candidate, finalUrl);
            if (resolvedStr) {
              const resolved = addImage(
                images,
                seenImages,
                resolvedStr,
                finalUrl
              );
              if (!imageUrl && resolved) imageUrl = resolved;
            }
          }
        };

        collectImagesFromCandidate(product.image);
        if (variant) collectImagesFromCandidate(variant.image);

        const rawOffers = product.offers ?? variant?.offers;
        if (rawOffers) {
          const offers = Array.isArray(rawOffers) ? rawOffers[0] : rawOffers;
          if (offers && typeof offers === "object") {
            const o = offers as Record<string, unknown>;
            const nestedFirst =
              Array.isArray(o.offers) &&
              o.offers[0] &&
              typeof o.offers[0] === "object"
                ? (o.offers[0] as Record<string, unknown>)
                : undefined;

            if (!availability) {
              const rawAvail =
                typeof o.availability === "string"
                  ? o.availability
                  : typeof nestedFirst?.availability === "string"
                    ? nestedFirst.availability
                    : undefined;
              availability = normalizeAvailability(rawAvail);
            }

            if (!priceAmount) {
              const offerCurrency =
                typeof o.priceCurrency === "string"
                  ? o.priceCurrency.toUpperCase()
                  : typeof nestedFirst?.priceCurrency === "string"
                    ? nestedFirst.priceCurrency.toUpperCase()
                    : currency;
              const rawPrice = (o.lowPrice ??
                o.price ??
                nestedFirst?.price) as string | number | undefined;
              const parsedPrice = parsePriceValue(rawPrice, offerCurrency);
              priceAmount = parsedPrice.priceAmount;
              currency = parsedPrice.currency;
            }

            const priceSpecs = Array.isArray(o.priceSpecification)
              ? o.priceSpecification
              : o.priceSpecification
                ? [o.priceSpecification]
                : [];
            for (const ps of priceSpecs) {
              if (!ps || typeof ps !== "object") continue;
              const psObj = ps as Record<string, unknown>;
              const pType =
                typeof psObj.priceType === "string" ? psObj.priceType : "";
              if (/ListPrice|SRP|MRP/i.test(pType)) {
                const parsedMrp = parsePriceValue(
                  psObj.price as string | number | undefined,
                  currency
                );
                if (
                  parsedMrp.priceAmount &&
                  priceAmount &&
                  parsedMrp.priceAmount > priceAmount
                ) {
                  originalPrice = parsedMrp.priceAmount;
                }
              }
            }
          }
        }
      } catch {
        // Ignore malformed JSON-LD blocks
      }
    });

    // 3. Amazon DOM extractor
    if (store.storeId === "amazon" || $("#productTitle").length > 0) {
      if (!title) {
        const amzTitle =
          $("#productTitle").text().trim() || $("#title").text().trim();
        title = acceptProductTitle(amzTitle);
      }

      if (!brand) {
        const rawBrand = $("#bylineInfo").text().trim();
        if (rawBrand) {
          brand = rawBrand
            .replace(/^Visit the\s+/i, "")
            .replace(/\s+Store$/i, "")
            .replace(/^Brand:\s*/i, "")
            .trim();
        }
      }

      if (!imageUrl) {
        const landing = $("#landingImage");
        let amzImg = normalizeImageUrl(landing.attr("data-old-hires"), finalUrl);

        if (!amzImg) {
          const dynJson = landing.attr("data-a-dynamic-image");
          if (dynJson) {
            try {
              const parsedDyn = JSON.parse(dynJson) as Record<string, unknown>;
              let bestArea = -1;
              let firstValid: string | undefined;

              for (const [key, dims] of Object.entries(parsedDyn)) {
                const validUrl = normalizeImageUrl(key, finalUrl);
                if (!validUrl) continue;
                if (!firstValid) firstValid = validUrl;

                if (
                  Array.isArray(dims) &&
                  dims.length >= 2 &&
                  typeof dims[0] === "number" &&
                  typeof dims[1] === "number" &&
                  Number.isFinite(dims[0]) &&
                  Number.isFinite(dims[1])
                ) {
                  const area = dims[0] * dims[1];
                  if (area > bestArea) {
                    bestArea = area;
                    amzImg = validUrl;
                  }
                }
              }

              if (!amzImg && firstValid) {
                amzImg = firstValid;
              }
            } catch {
              // Ignore malformed dynamic image map
            }
          }
        }

        if (!amzImg) {
          amzImg =
            normalizeImageUrl(landing.attr("src"), finalUrl) ??
            normalizeImageUrl($("#imgBlkFront").attr("src"), finalUrl) ??
            normalizeImageUrl($("#main-image").attr("src"), finalUrl) ??
            normalizeImageUrl($("#ebooksImgBlkFront").attr("src"), finalUrl);
        }

        if (amzImg) {
          imageUrl = amzImg;
        }
      }

      if (imageUrl) {
        addImage(images, seenImages, imageUrl, finalUrl);
      }

      if (!priceAmount) {
        const priceSelectors = [
          "#corePriceDisplay_desktop_feature_div .a-price:not(.a-text-price)",
          "#corePrice_feature_div .a-price:not(.a-text-price)",
          ".a-price:not(.a-text-price)",
        ];

        for (const selector of priceSelectors) {
          const el = $(selector).first();
          if (el.length === 0) continue;

          const wholeRaw = el.find(".a-price-whole").first().text().trim();
          const whole = wholeRaw.replace(/\s*\.\s*$/, "").trim();
          const fractionRaw = el
            .find(".a-price-fraction")
            .first()
            .text()
            .trim();
          const fractionDigits = fractionRaw.replace(/\D/g, "");
          const symbol = el.find(".a-price-symbol").first().text().trim();
          const offscreen = el.find(".a-offscreen").first().text().trim();

          if (whole && /\d/.test(whole)) {
            const hasNonZeroFraction =
              fractionDigits.length > 0 && !/^0+$/.test(fractionDigits);
            const numericPart = hasNonZeroFraction
              ? `${whole}.${fractionDigits}`
              : whole;
            const inferredCurrency =
              !symbol && offscreen
                ? parsePriceValue(offscreen, currency).currency
                : currency;
            const candidate = symbol ? `${symbol}${numericPart}` : numericPart;
            const parsedPrice = parsePriceValue(candidate, inferredCurrency);
            priceAmount = parsedPrice.priceAmount;
            currency = parsedPrice.currency;
            break;
          }

          if (offscreen) {
            const parsedPrice = parsePriceValue(offscreen, currency);
            priceAmount = parsedPrice.priceAmount;
            currency = parsedPrice.currency;
            break;
          }
        }
      }

      if (!originalPrice && priceAmount) {
        const mrpSelectors = [
          "#corePriceDisplay_desktop_feature_div .a-text-price .a-offscreen",
          "#corePrice_feature_div .a-text-price .a-offscreen",
          ".basisPrice .a-offscreen",
        ];
        for (const sel of mrpSelectors) {
          const rawMrp = $(sel).first().text().trim();
          if (!rawMrp) continue;
          const parsedMrp = parsePriceValue(rawMrp, currency);
          if (parsedMrp.priceAmount && parsedMrp.priceAmount > priceAmount) {
            originalPrice = parsedMrp.priceAmount;
            break;
          }
        }
      }

      if (rating === undefined) {
        const ratingText =
          $("#acrPopover").attr("title") ??
          $("#acrPopover .a-size-base").first().text();
        rating = parseRating(ratingText);
      }

      if (reviewCount === undefined) {
        reviewCount = parseCount($("#acrCustomerReviewText").first().text());
      }

      if (!availability) {
        availability = normalizeAvailability(
          $("#availability span").first().text()
        );
      }

      if (!color) {
        color =
          cleanDetailText($("#variation_color_name .selection").first().text(), 40) ??
          cleanDetailText(
            $("#inline-twister-expanded-dimension-text-color_name")
              .first()
              .text(),
            40
          );
      }

      if (!size) {
        size =
          cleanDetailText($("#variation_size_name .selection").first().text(), 24) ??
          cleanDetailText(
            $("#inline-twister-expanded-dimension-text-size_name")
              .first()
              .text(),
            24
          ) ??
          cleanDetailText(
            $("#native_dropdown_selected_size_name option[selected]")
              .first()
              .text(),
            24
          );
      }

      if (availableSizes.length === 0) {
        const amzSizes: Array<string | undefined> = [];
        $("#variation_size_name li .a-button-text").each((_, el) => {
          amzSizes.push($(el).text());
        });
        if (amzSizes.length === 0) {
          $("#native_dropdown_selected_size_name option").each((_, el) => {
            amzSizes.push($(el).text());
          });
        }
        availableSizes = normalizeSizeList(amzSizes);
      }

      $("#feature-bullets ul li span.a-list-item").each((_, el) => {
        addHighlight(highlights, seenHighlights, $(el).text());
      });

      $("#productOverview_feature_div tr").each((_, tr) => {
        const tds = $(tr).find("td");
        if (tds.length >= 2) {
          addSpec(
            specs,
            seenSpecs,
            tds.eq(0).text(),
            tds.eq(1).text()
          );
        }
      });

      $(
        "#productDetails_techSpec_section_1 tr, #productDetails_techSpec_section_2 tr, #productDetails_detailBullets_sections1 tr"
      ).each((_, tr) => {
        const th = $(tr).find("th").first();
        const td = $(tr).find("td").first();
        if (th.length && td.length) {
          addSpec(specs, seenSpecs, th.text(), td.text());
        }
      });

      $("#detailBullets_feature_div li span.a-list-item").each((_, el) => {
        const text = cleanDetailText($(el).text(), 220);
        if (!text) return;
        const colonIdx = text.indexOf(":");
        if (colonIdx > 1) {
          addSpec(
            specs,
            seenSpecs,
            text.slice(0, colonIdx),
            text.slice(colonIdx + 1)
          );
        }
      });

      if (!description) {
        const descText =
          $("#productDescription p").first().text() ||
          $("#productDescription").first().text();
        description = cleanDetailText(descText, 600);
      }
    }

    // 4. OpenGraph, Meta tags & Generic/Flipkart spec tables fallback
    if (!title) {
      const titleCandidates = [
        $('meta[property="og:title"]').attr("content"),
        $('meta[name="twitter:title"]').attr("content"),
        $("title").text(),
      ];
      for (const candidate of titleCandidates) {
        const accepted = acceptProductTitle(candidate);
        if (accepted) {
          title = accepted;
          break;
        }
      }
    }

    if (!imageUrl) {
      const ogCandidates = [
        $('meta[property="og:image"]').attr("content"),
        $('meta[property="og:image:secure_url"]').attr("content"),
        $('meta[property="og:image:url"]').attr("content"),
        $('meta[name="twitter:image"]').attr("content"),
        $('meta[name="twitter:image:src"]').attr("content"),
        $('link[rel="image_src"]').attr("href"),
        $('img[itemprop="image"]').attr("src"),
      ];
      for (const candidate of ogCandidates) {
        const resolved = resolveImageCandidate(candidate, finalUrl);
        if (resolved) {
          imageUrl = resolved;
          break;
        }
      }
    }

    if (imageUrl) {
      addImage(images, seenImages, imageUrl, finalUrl);
    }

    if (!priceAmount) {
      const metaPrice =
        $('meta[property="product:price:amount"]').attr("content") ??
        $('meta[property="og:price:amount"]').attr("content") ??
        $('[itemprop="price"]').attr("content") ??
        $('meta[name="twitter:data1"]').attr("content");
      const metaCurr =
        $('meta[property="product:price:currency"]').attr("content") ??
        $('meta[property="og:price:currency"]').attr("content") ??
        $('[itemprop="priceCurrency"]').attr("content");
      if (metaPrice) {
        const parsedPrice = parsePriceValue(
          metaPrice,
          metaCurr ? metaCurr.toUpperCase() : currency
        );
        priceAmount = parsedPrice.priceAmount;
        currency = parsedPrice.currency;
      }
    }

    if (!color) {
      color = cleanDetailText(
        $('meta[property="product:color"]').attr("content"),
        40
      );
    }

    if (!availability) {
      availability = normalizeAvailability(
        $('meta[property="product:availability"]').attr("content") ??
          $('meta[property="og:availability"]').attr("content")
      );
    }

    if (!description) {
      const metaDesc = cleanDetailText(
        $('meta[property="og:description"]').attr("content") ??
          $('meta[name="description"]').attr("content"),
        600
      );
      if (
        metaDesc &&
        !/^buy\s+.*?\s+online at best price/i.test(metaDesc) &&
        metaDesc.length >= (title?.length ?? 0) + 20
      ) {
        description = metaDesc;
      }
    }

    if (specs.length === 0) {
      $("table tr").each((_, tr) => {
        if (specs.length >= 16) return;
        const row = $(tr);
        if (row.closest("nav, header, footer").length > 0) return;
        const ths = row.children("th");
        const tds = row.children("td");
        if (ths.length === 1 && tds.length === 1) {
          addSpec(specs, seenSpecs, ths.eq(0).text(), tds.eq(0).text());
        } else if (ths.length === 0 && tds.length === 2) {
          addSpec(specs, seenSpecs, tds.eq(0).text(), tds.eq(1).text());
        }
      });
    }

    if (highlights.length === 0 && store.storeId === "flipkart") {
      $('div:contains("Highlights") + div ul li, [class*="highlight"] ul li').each(
        (_, li) => {
          addHighlight(highlights, seenHighlights, $(li).text());
        }
      );
    }

    // 5. __NEXT_DATA__ bounded fallback extractor
    if (
      !title ||
      !imageUrl ||
      !priceAmount ||
      !description ||
      specs.length === 0
    ) {
      const nextDataRaw = $("script#__NEXT_DATA__").text();
      if (nextDataRaw) {
        try {
          const nextJson = JSON.parse(nextDataRaw);
          const extracted = extractFromNextData(nextJson, finalUrl, currency);
          if (extracted) {
            if (!title && extracted.title) title = extracted.title;
            if (!brand && extracted.brand) brand = extracted.brand;
            if (!imageUrl && extracted.imageUrl) {
              imageUrl = extracted.imageUrl;
              addImage(images, seenImages, imageUrl, finalUrl);
            }
            if (!priceAmount && extracted.priceAmount) {
              priceAmount = extracted.priceAmount;
              if (extracted.currency) currency = extracted.currency;
            }
            if (
              !originalPrice &&
              extracted.originalPrice &&
              priceAmount &&
              extracted.originalPrice > priceAmount
            ) {
              originalPrice = extracted.originalPrice;
            }
            if (!description && extracted.description) {
              description = extracted.description;
            }
            if (!color && extracted.color) color = extracted.color;
            if (rating === undefined && extracted.rating !== undefined) {
              rating = extracted.rating;
            }
            if (
              reviewCount === undefined &&
              extracted.reviewCount !== undefined
            ) {
              reviewCount = extracted.reviewCount;
            }
            if (!availability && extracted.availability) {
              availability = extracted.availability;
            }
            if (availableSizes.length === 0 && extracted.availableSizes?.length) {
              availableSizes = extracted.availableSizes;
            }
            if (highlights.length === 0 && extracted.highlights?.length) {
              for (const h of extracted.highlights) {
                addHighlight(highlights, seenHighlights, h);
              }
            }
            if (specs.length === 0 && extracted.specs?.length) {
              for (const s of extracted.specs) {
                addSpec(specs, seenSpecs, s.label, s.value);
              }
            }
          }
        } catch {
          // Ignore malformed __NEXT_DATA__ JSON
        }
      }
    }
  }

  const fallbackUsed = !title;
  const finalTitle = title ?? shareTitleHint ?? titleFromUrlSlug(finalUrl);
  const validOriginalPrice =
    priceAmount !== undefined &&
    originalPrice !== undefined &&
    originalPrice > priceAmount
      ? originalPrice
      : undefined;

  if (imageUrl && images.length > 0 && images[0] !== imageUrl) {
    const deduped = [imageUrl, ...images.filter((u) => u !== imageUrl)].slice(
      0,
      6
    );
    images.splice(0, images.length, ...deduped);
  }

  return {
    rawUrl,
    canonicalUrl,
    storeId: store.storeId,
    storeName: store.storeName,
    storeDomain: store.storeDomain,
    title: finalTitle,
    brand,
    imageUrl,
    images: images.length > 0 ? images : undefined,
    priceAmount,
    originalPrice: validOriginalPrice,
    currency,
    size,
    availableSizes: availableSizes.length > 0 ? availableSizes : undefined,
    color,
    category: inferCategory(finalTitle, finalUrl.pathname),
    description,
    rating,
    reviewCount,
    availability,
    highlights: highlights.length > 0 ? highlights : undefined,
    specs: specs.length > 0 ? specs : undefined,
    fallbackUsed,
  };
}

export function mergeResolved(
  primary: ResolvedProduct,
  secondary: ResolvedProduct
): ResolvedProduct {
  const takeSecondaryIdentity = primary.fallbackUsed && !secondary.fallbackUsed;
  const mergedTitle = takeSecondaryIdentity ? secondary.title : primary.title;
  const mergedCanonicalUrl = takeSecondaryIdentity
    ? secondary.canonicalUrl
    : primary.canonicalUrl;
  let mergedCategory = takeSecondaryIdentity
    ? secondary.category
    : primary.category;

  if (mergedTitle !== primary.title) {
    try {
      mergedCategory = inferCategory(
        mergedTitle,
        new URL(mergedCanonicalUrl).pathname
      );
    } catch {
      mergedCategory = inferCategory(mergedTitle);
    }
  }

  const mergedPriceAmount = primary.priceAmount ?? secondary.priceAmount;
  const candidateOriginalPrice =
    primary.originalPrice ?? secondary.originalPrice;
  const mergedOriginalPrice =
    mergedPriceAmount !== undefined &&
    candidateOriginalPrice !== undefined &&
    candidateOriginalPrice > mergedPriceAmount
      ? candidateOriginalPrice
      : undefined;

  const mergedImageUrl = primary.imageUrl ?? secondary.imageUrl;
  const imagePool: string[] = [];
  const seenImages = new Set<string>();
  const pushImg = (u: string | undefined) => {
    if (u && !seenImages.has(u) && imagePool.length < 6) {
      seenImages.add(u);
      imagePool.push(u);
    }
  };
  pushImg(mergedImageUrl);
  for (const u of primary.images ?? []) pushImg(u);
  for (const u of secondary.images ?? []) pushImg(u);

  return {
    ...primary,
    canonicalUrl: mergedCanonicalUrl,
    storeId: takeSecondaryIdentity ? secondary.storeId : primary.storeId,
    storeName: takeSecondaryIdentity ? secondary.storeName : primary.storeName,
    storeDomain: takeSecondaryIdentity
      ? secondary.storeDomain
      : primary.storeDomain,
    title: mergedTitle,
    brand: primary.brand ?? secondary.brand,
    imageUrl: mergedImageUrl,
    images: imagePool.length > 0 ? imagePool : undefined,
    priceAmount: mergedPriceAmount,
    originalPrice: mergedOriginalPrice,
    currency: primary.priceAmount
      ? primary.currency
      : secondary.priceAmount
        ? secondary.currency
        : primary.currency,
    size: primary.size ?? secondary.size,
    availableSizes: primary.availableSizes?.length
      ? primary.availableSizes
      : secondary.availableSizes,
    color: primary.color ?? secondary.color,
    category: mergedCategory,
    description: primary.description ?? secondary.description,
    rating: primary.rating ?? secondary.rating,
    reviewCount: primary.reviewCount ?? secondary.reviewCount,
    availability: primary.availability ?? secondary.availability,
    highlights: primary.highlights?.length
      ? primary.highlights
      : secondary.highlights,
    specs: primary.specs?.length ? primary.specs : secondary.specs,
    fallbackUsed: primary.fallbackUsed && secondary.fallbackUsed,
  };
}
