import dns from "node:dns";
import net from "node:net";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata",
]);

const DEFAULT_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15";

const MULTI_LABEL_PUBLIC_SUFFIXES = new Set([
  "co.in",
  "co.uk",
  "com.au",
  "net.au",
  "org.au",
  "co.jp",
  "org.uk",
  "gov.uk",
  "ac.uk",
  "net.in",
  "org.in",
  "com.br",
  "co.nz",
  "co.za",
  "com.sg",
  "com.mx",
  "co.kr",
  "com.hk",
  "com.tw",
  "com.tr",
  "com.my",
  "com.ph",
  "co.id",
  "com.th",
]);

function normalizeHost(hostname: string): string {
  return hostname.toLowerCase().replace(/\.+$/, "");
}

function hostMatchesCookieDomain(host: string, cookieDomain: string): boolean {
  if (host === cookieDomain) return true;
  if (net.isIP(host) !== 0 || net.isIP(cookieDomain) !== 0) return false;
  return host.endsWith(`.${cookieDomain}`);
}

function isPublicCookieSuffix(domain: string): boolean {
  if (!domain || !domain.includes(".")) return true;
  return MULTI_LABEL_PUBLIC_SUFFIXES.has(domain);
}

function parseSetCookieDomainAttr(parts: string[]): string | undefined {
  let domainAttr: string | undefined;
  for (const attr of parts) {
    const trimmed = attr.trim();
    if (trimmed.toLowerCase().startsWith("domain=")) {
      domainAttr = trimmed
        .slice(7)
        .trim()
        .replace(/^\.+|\.+$/g, "")
        .toLowerCase();
    }
  }
  return domainAttr;
}

function extractSetCookies(headers: Headers): string[] {
  const getSetCookie = (
    headers as Headers & { getSetCookie?: () => string[] }
  ).getSetCookie;
  if (typeof getSetCookie === "function") {
    return getSetCookie.call(headers);
  }
  const single = headers.get("set-cookie");
  return single ? [single] : [];
}

function ipv4ToInt(ip: string): number {
  const parts = ip.split(".").map((n) => Number.parseInt(n, 10));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return 0;
  }
  return (
    ((parts[0] << 24) >>> 0) +
    ((parts[1] << 16) >>> 0) +
    ((parts[2] << 8) >>> 0) +
    (parts[3] >>> 0)
  );
}

function inIpv4Cidr(ipInt: number, base: string, maskBits: number): boolean {
  const baseInt = ipv4ToInt(base);
  const mask = maskBits === 0 ? 0 : (~0 << (32 - maskBits)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const trimmed = ip.trim().toLowerCase();
  const version = net.isIP(trimmed);

  if (version === 4) {
    const ipInt = ipv4ToInt(trimmed);
    return (
      inIpv4Cidr(ipInt, "0.0.0.0", 8) ||
      inIpv4Cidr(ipInt, "10.0.0.0", 8) ||
      inIpv4Cidr(ipInt, "100.64.0.0", 10) ||
      inIpv4Cidr(ipInt, "127.0.0.0", 8) ||
      inIpv4Cidr(ipInt, "169.254.0.0", 16) ||
      inIpv4Cidr(ipInt, "172.16.0.0", 12) ||
      inIpv4Cidr(ipInt, "192.0.0.0", 24) ||
      inIpv4Cidr(ipInt, "192.0.2.0", 24) ||
      inIpv4Cidr(ipInt, "192.168.0.0", 16) ||
      inIpv4Cidr(ipInt, "198.18.0.0", 15) ||
      inIpv4Cidr(ipInt, "198.51.100.0", 24) ||
      inIpv4Cidr(ipInt, "203.0.113.0", 24) ||
      inIpv4Cidr(ipInt, "224.0.0.0", 4) ||
      inIpv4Cidr(ipInt, "240.0.0.0", 4)
    );
  }

  if (version === 6) {
    if (trimmed === "::" || trimmed === "::1") return true;

    if (trimmed.startsWith("::ffff:")) {
      const mapped = trimmed.slice(7);
      if (net.isIP(mapped) === 4) {
        return isPrivateOrReservedIp(mapped);
      }
      const hexParts = mapped.split(":");
      if (hexParts.length === 2) {
        const hi = Number.parseInt(hexParts[0], 16);
        const lo = Number.parseInt(hexParts[1], 16);
        if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
          const ipv4 = `${(hi >> 8) & 0xff}.${hi & 0xff}.${(lo >> 8) & 0xff}.${lo & 0xff}`;
          return isPrivateOrReservedIp(ipv4);
        }
      }
    }

    if (trimmed.startsWith("fc") || trimmed.startsWith("fd")) return true;
    if (/^fe[89ab][0-9a-f]:/i.test(trimmed)) return true;
    if (trimmed.startsWith("ff")) return true;

    return false;
  }

  return true;
}

export class SsrfBlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SsrfBlockedError";
  }
}

export async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new SsrfBlockedError("Invalid URL");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new SsrfBlockedError("Unsupported URL protocol");
  }

  const rawHostname = parsed.hostname.toLowerCase();
  const hostname =
    rawHostname.startsWith("[") && rawHostname.endsWith("]")
      ? rawHostname.slice(1, -1)
      : rawHostname;
  if (
    !hostname ||
    BLOCKED_HOSTNAMES.has(hostname) ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".localhost")
  ) {
    throw new SsrfBlockedError("Hostname is not allowed");
  }

  if (net.isIP(hostname) !== 0) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new SsrfBlockedError("Private IP address is not allowed");
    }
    return parsed;
  }

  let records: Array<{ address: string }>;
  try {
    records = await dns.promises.lookup(hostname, { all: true });
  } catch {
    return parsed;
  }

  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new SsrfBlockedError("Resolved to a private IP address");
    }
  }

  return parsed;
}

async function readStreamWithCap(
  body: ReadableStream<Uint8Array> | null,
  maxBytes: number
): Promise<Uint8Array> {
  if (!body) return new Uint8Array(0);
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      const remaining = maxBytes - total;
      if (remaining <= 0) {
        await reader.cancel();
        break;
      }
      const slice =
        value.byteLength > remaining ? value.subarray(0, remaining) : value;
      chunks.push(slice);
      total += slice.byteLength;
    }
  }

  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return combined;
}

export async function safeFetchWithRedirects(
  rawUrl: string,
  options: {
    maxRedirects?: number;
    timeoutMs?: number;
    maxBytes?: number;
    userAgent?: string;
  } = {}
): Promise<{ finalUrl: URL; status: number; html: string }> {
  const maxRedirects = options.maxRedirects ?? 5;
  const timeoutMs = options.timeoutMs ?? 9000;
  const maxBytes = options.maxBytes ?? 3 * 1024 * 1024;
  const userAgent = options.userAgent ?? DEFAULT_UA;

  let currentUrl = await assertSafePublicUrl(rawUrl);
  const cookieBuckets = new Map<
    string,
    { domain: string; hostOnly: boolean; cookies: Map<string, string> }
  >();

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const headers: Record<string, string> = {
      "User-Agent": userAgent,
      Accept:
        "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "en-IN,en-US;q=0.9,en;q=0.8",
    };

    const currentHost = normalizeHost(currentUrl.hostname);
    const applicableCookies: string[] = [];
    for (const bucket of cookieBuckets.values()) {
      const matches = bucket.hostOnly
        ? currentHost === bucket.domain
        : hostMatchesCookieDomain(currentHost, bucket.domain);
      if (matches) {
        for (const pair of bucket.cookies.values()) {
          applicableCookies.push(pair);
        }
      }
    }
    if (applicableCookies.length > 0) {
      headers.Cookie = applicableCookies.join("; ");
    }

    try {
      const response = await fetch(currentUrl.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers,
      });

      const setCookies = extractSetCookies(response.headers);
      if (setCookies.length > 0) {
        for (const rawCookie of setCookies) {
          const parts = rawCookie.split(";");
          const pair = parts[0]?.trim();
          if (!pair) continue;
          const eqIdx = pair.indexOf("=");
          if (eqIdx <= 0) continue;
          const name = pair.slice(0, eqIdx).trim();
          if (!name) continue;

          const domainAttr = parseSetCookieDomainAttr(parts.slice(1));
          let targetDomain: string;
          let hostOnly: boolean;

          if (domainAttr !== undefined) {
            if (
              isPublicCookieSuffix(domainAttr) ||
              !hostMatchesCookieDomain(currentHost, domainAttr)
            ) {
              continue;
            }
            targetDomain = domainAttr;
            hostOnly = false;
          } else {
            targetDomain = currentHost;
            hostOnly = true;
          }

          const bucketKey = `${hostOnly ? "H" : "D"}:${targetDomain}`;
          let bucket = cookieBuckets.get(bucketKey);
          if (!bucket) {
            bucket = {
              domain: targetDomain,
              hostOnly,
              cookies: new Map<string, string>(),
            };
            cookieBuckets.set(bucketKey, bucket);
          }
          bucket.cookies.set(name, pair);
        }
      }

      if (
        response.status >= 300 &&
        response.status < 400 &&
        response.headers.get("location")
      ) {
        const nextLocation = response.headers.get("location")!;
        const resolvedNext = new URL(nextLocation, currentUrl).toString();
        currentUrl = await assertSafePublicUrl(resolvedNext);
        continue;
      }

      const combined = await readStreamWithCap(response.body, maxBytes);
      const html = new TextDecoder("utf-8", { fatal: false }).decode(combined);
      return { finalUrl: currentUrl, status: response.status, html };
    } finally {
      clearTimeout(timer);
    }
  }

  throw new Error("Too many redirects");
}

export async function safeFetchImage(
  rawUrl: string,
  options: { maxRedirects?: number; timeoutMs?: number; maxBytes?: number } = {}
): Promise<{ buffer: Uint8Array; contentType: string }> {
  const maxRedirects = options.maxRedirects ?? 5;
  const timeoutMs = options.timeoutMs ?? 8000;
  const maxBytes = options.maxBytes ?? 5 * 1024 * 1024;

  let currentUrl = await assertSafePublicUrl(rawUrl);
  let redirects = 0;
  let retriedWithReferer = false;

  while (true) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const headers: Record<string, string> = {
      "User-Agent": DEFAULT_UA,
      Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      "Accept-Language": "en-IN,en-US;q=0.9,en;q=0.8",
    };
    if (retriedWithReferer) {
      headers.Referer = `${currentUrl.origin}/`;
    }

    try {
      const response = await fetch(currentUrl.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers,
      });

      if (
        response.status >= 300 &&
        response.status < 400 &&
        response.headers.get("location")
      ) {
        if (redirects >= maxRedirects) {
          throw new Error("Too many redirects");
        }
        redirects++;
        const nextLocation = response.headers.get("location")!;
        const resolvedNext = new URL(nextLocation, currentUrl).toString();
        currentUrl = await assertSafePublicUrl(resolvedNext);
        continue;
      }

      if (
        (response.status === 403 || response.status === 401) &&
        !retriedWithReferer
      ) {
        retriedWithReferer = true;
        currentUrl = await assertSafePublicUrl(currentUrl.toString());
        continue;
      }

      if (!response.ok) {
        throw new Error(`Image fetch returned HTTP ${response.status}`);
      }

      const contentType =
        response.headers.get("content-type")?.split(";")[0]?.trim() ?? "";
      if (!contentType.startsWith("image/")) {
        throw new Error("Upstream response is not an image");
      }

      const buffer = await readStreamWithCap(response.body, maxBytes);
      return { buffer, contentType };
    } finally {
      clearTimeout(timer);
    }
  }
}
