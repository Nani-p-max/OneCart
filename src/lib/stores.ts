import type { ItemCategory, StoreInfo } from "./types";

export function detectStore(url: URL, html?: string): StoreInfo {
  const host = url.hostname.toLowerCase().replace(/^www\./, "");

  if (
    host.includes("amazon.") ||
    host === "amzn.in" ||
    host === "amzn.to" ||
    host === "a.co"
  ) {
    return { storeId: "amazon", storeName: "Amazon", storeDomain: host };
  }

  if (
    host.includes("flipkart.com") ||
    host === "fkrt.it" ||
    host === "dl.flipkart.com"
  ) {
    return { storeId: "flipkart", storeName: "Flipkart", storeDomain: host };
  }

  if (host.includes("myntra.com") || host === "myntr.it") {
    return { storeId: "myntra", storeName: "Myntra", storeDomain: host };
  }

  if (host.includes("ajio.com") || host === "ajiio.in") {
    return { storeId: "ajio", storeName: "Ajio", storeDomain: host };
  }

  if (host.includes("zara.com")) {
    return { storeId: "zara", storeName: "Zara", storeDomain: host };
  }

  if (host === "hm.com" || host.endsWith(".hm.com")) {
    return { storeId: "hm", storeName: "H&M", storeDomain: host };
  }

  if (host.includes("nykaa.com") || host.includes("nykaafashion.com")) {
    return { storeId: "nykaa", storeName: "Nykaa", storeDomain: host };
  }

  if (host.includes("meesho.com")) {
    return { storeId: "meesho", storeName: "Meesho", storeDomain: host };
  }

  if (
    host.endsWith(".myshopify.com") ||
    (html &&
      (html.includes("Shopify.shop") || html.includes("cdn.shopify.com")))
  ) {
    const cleanRoot = host.split(".")[0] ?? "Shopify";
    const formatted =
      cleanRoot.charAt(0).toUpperCase() + cleanRoot.slice(1);
    return {
      storeId: "shopify",
      storeName: formatted === "Myshopify" ? "Shopify store" : formatted,
      storeDomain: host,
    };
  }

  const parts = host.split(".");
  const base = parts.length >= 2 ? parts[parts.length - 2] : parts[0];
  const storeName = base
    ? base.charAt(0).toUpperCase() + base.slice(1)
    : "Store";

  return { storeId: "other", storeName, storeDomain: host };
}

const CATEGORY_RULES: Array<{ category: ItemCategory; keywords: string[] }> = [
  {
    category: "footwear",
    keywords: [
      "shoe",
      "shoes",
      "sneaker",
      "sneakers",
      "boot",
      "boots",
      "sandal",
      "sandals",
      "loafer",
      "loafers",
      "heel",
      "heels",
      "slipper",
      "slides",
      "running",
      "trainer",
    ],
  },
  {
    category: "clothing",
    keywords: [
      "shirt",
      "t-shirt",
      "tshirt",
      "tee",
      "jeans",
      "trouser",
      "trousers",
      "pants",
      "jacket",
      "hoodie",
      "kurta",
      "dress",
      "blazer",
      "linen",
      "sweater",
      "pullover",
      "overshirt",
      "chino",
      "shorts",
      "skirt",
      "top",
      "sweatshirt",
    ],
  },
  {
    category: "electronics",
    keywords: [
      "headphone",
      "headphones",
      "earbud",
      "earbuds",
      "phone",
      "laptop",
      "charger",
      "keyboard",
      "mouse",
      "monitor",
      "speaker",
      "camera",
      "smartwatch",
      "tablet",
      "usb",
      "adapter",
    ],
  },
  {
    category: "accessories",
    keywords: [
      "bag",
      "backpack",
      "tote",
      "wallet",
      "belt",
      "sunglass",
      "sunglasses",
      "cap",
      "hat",
      "watch",
      "ring",
      "necklace",
      "bracelet",
      "scarf",
    ],
  },
  {
    category: "beauty",
    keywords: [
      "serum",
      "perfume",
      "fragrance",
      "lipstick",
      "cleanser",
      "sunscreen",
      "moisturizer",
      "shampoo",
      "conditioner",
      "cream",
      "lotion",
    ],
  },
  {
    category: "home",
    keywords: [
      "lamp",
      "mug",
      "chair",
      "desk",
      "cushion",
      "rug",
      "bottle",
      "candle",
      "blanket",
      "towel",
      "kettle",
      "organizer",
    ],
  },
];

export function inferCategory(title: string, urlPath = ""): ItemCategory {
  const haystack = `${title} ${urlPath}`.toLowerCase();
  for (const rule of CATEGORY_RULES) {
    for (const kw of rule.keywords) {
      const pattern = new RegExp(`\\b${kw}\\b`, "i");
      if (pattern.test(haystack)) {
        return rule.category;
      }
    }
  }
  return "other";
}
