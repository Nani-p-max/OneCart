const TRACKING_PARAMS = new Set([
  "ref",
  "ref_",
  "tag",
  "affid",
  "fbclid",
  "gclid",
  "igshid",
  "si",
  "smid",
  "psc",
  "qid",
  "sr",
  "crid",
  "sprefix",
  "dib",
  "dib_tag",
  "linkcode",
  "th",
  "mc_cid",
  "mc_eid",
  "yclid",
  "cmpid",
  "src",
]);

const URL_REGEX = /https?:\/\/[^\s<>"')\]]+/i;
const FORBIDDEN_SCHEME_REGEX =
  /(?:javascript|data|file|ftp|mailto|vbscript):/i;
const BARE_URL_REGEX =
  /(?:^|[\s(])((?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s<>"')\]]*)?)/gi;

const NON_TLD_FILE_EXTENSIONS = new Set([
  "png",
  "jpg",
  "jpeg",
  "gif",
  "webp",
  "svg",
  "bmp",
  "ico",
  "avif",
  "tiff",
  "pdf",
  "css",
  "scss",
  "less",
  "js",
  "ts",
  "tsx",
  "jsx",
  "mjs",
  "cjs",
  "html",
  "htm",
  "json",
  "xml",
  "yaml",
  "yml",
  "txt",
  "csv",
  "log",
  "zip",
  "rar",
  "7z",
  "tar",
  "gz",
  "mp4",
  "mov",
  "avi",
  "mkv",
  "webm",
  "mp3",
  "wav",
  "ogg",
  "flac",
  "woff",
  "woff2",
  "ttf",
  "otf",
  "eot",
  "exe",
  "dmg",
  "apk",
  "ipa",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
]);

function extractBareDomainUrl(input: string): {
  url: string;
  matchedToken: string;
} | null {
  if (!input || FORBIDDEN_SCHEME_REGEX.test(input)) return null;

  BARE_URL_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = BARE_URL_REGEX.exec(input)) !== null) {
    const rawToken = match[1];
    const cleaned = rawToken.replace(/[.,;!?]+$/, "");
    const hostPart = cleaned.split(/[/?#]/)[0] ?? "";
    const labels = hostPart.split(".");
    const tld = labels[labels.length - 1]?.toLowerCase() ?? "";

    if (!/^[a-z]{2,}$/i.test(tld) || NON_TLD_FILE_EXTENSIONS.has(tld)) {
      continue;
    }

    const withScheme = `https://${cleaned}`;
    if (isSafeHttpUrl(withScheme)) {
      return { url: withScheme, matchedToken: rawToken };
    }
  }

  return null;
}

export function isSafeHttpUrl(value: string | undefined | null): boolean {
  if (!value || typeof value !== "string") return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function extractUrlFromSharePayload(payload: {
  url?: string;
  text?: string;
  title?: string;
}): { extractedUrl: string | null; shareTitleHint?: string } {
  const rawUrlCandidate = payload.url?.trim() ?? "";
  const rawText = payload.text?.trim() ?? "";
  const rawTitle = payload.title?.trim() ?? "";

  let extractedUrl: string | null = null;
  let matchedBareToken: string | null = null;

  if (!FORBIDDEN_SCHEME_REGEX.test(rawUrlCandidate)) {
    if (isSafeHttpUrl(rawUrlCandidate)) {
      extractedUrl = rawUrlCandidate;
    } else {
      const rawTextForbidden = FORBIDDEN_SCHEME_REGEX.test(rawText);
      const match =
        (!rawTextForbidden ? rawText.match(URL_REGEX) : null) ??
        rawUrlCandidate.match(URL_REGEX);
      if (match && isSafeHttpUrl(match[0])) {
        extractedUrl = match[0].replace(/[.,;!?]+$/, "");
      } else {
        const bareFromUrl = extractBareDomainUrl(rawUrlCandidate);
        if (bareFromUrl) {
          extractedUrl = bareFromUrl.url;
        } else if (!rawTextForbidden) {
          const bareFromText = extractBareDomainUrl(rawText);
          if (bareFromText) {
            extractedUrl = bareFromText.url;
            matchedBareToken = bareFromText.matchedToken;
          }
        }
      }
    }
  }

  // Build clean shareTitleHint from title or remaining text
  let hint = rawTitle;
  if (!hint && rawText) {
    let textWithoutUrl = rawText.replace(URL_REGEX, "");
    if (matchedBareToken) {
      textWithoutUrl = textWithoutUrl.replace(matchedBareToken, "");
    }
    hint = textWithoutUrl
      .replace(/^(check out this( product)?( on [a-z0-9.]+)?[:\-\s]*)/i, "")
      .replace(/^(i found this on [a-z0-9.]+[:\-\s]*)/i, "")
      .replace(/[\s\-:|]+$/, "")
      .trim();
  }

  if (hint && hint.length < 3) {
    hint = "";
  }

  return {
    extractedUrl,
    shareTitleHint: hint || undefined,
  };
}

export function canonicalizeUrl(rawUrl: string): string {
  const parsed = new URL(rawUrl.trim());
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http and https URLs are supported");
  }

  const keysToDelete: string[] = [];
  parsed.searchParams.forEach((_, key) => {
    const lower = key.toLowerCase();
    if (lower.startsWith("utm_") || TRACKING_PARAMS.has(lower)) {
      keysToDelete.push(key);
    }
  });
  for (const key of keysToDelete) {
    parsed.searchParams.delete(key);
  }

  // Remove empty hash
  if (parsed.hash === "#") {
    parsed.hash = "";
  }

  // Amazon DP canonicalization when /dp/ASIN or /gp/product/ASIN is present
  if (/amazon\.|amzn\./i.test(parsed.hostname)) {
    const dpMatch = parsed.pathname.match(
      /(?:\/dp\/|\/gp\/product\/)([A-Z0-9]{10})(?:\/|$)/i
    );
    if (dpMatch) {
      parsed.pathname = `/dp/${dpMatch[1].toUpperCase()}`;
      parsed.search = "";
      parsed.hash = "";
    }
  }

  return parsed.toString();
}

export function titleFromUrlSlug(url: URL): string {
  const ignoredSegments = new Set([
    "dp",
    "gp",
    "product",
    "products",
    "p",
    "buy",
    "item",
    "shop",
    "in",
    "en",
    "us",
    "shirts",
    "shoes",
    "clothing",
    "itm",
  ]);

  const segments = url.pathname
    .split("/")
    .map((s) => decodeURIComponent(s).trim())
    .filter(Boolean)
    .filter((s) => {
      const lower = s.toLowerCase();
      if (ignoredSegments.has(lower)) return false;
      if (/^[0-9]+$/.test(s)) return false;
      if (/^[a-z0-9]{8,12}$/i.test(s) && !s.includes("-")) return false;
      return s.length >= 3;
    });

  if (segments.length === 0) {
    return `Saved item from ${url.hostname.replace(/^www\./, "")}`;
  }

  // Pick longest descriptive segment
  const best = segments.sort((a, b) => b.length - a.length)[0];
  const cleaned = best
    .replace(/\.[a-z0-9]{2,5}$/i, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return `Saved item from ${url.hostname.replace(/^www\./, "")}`;
  }

  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}
