import dns from "node:dns";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mergeResolved, parseProductHtml } from "../metadata";
import {
  assertSafePublicUrl,
  isPrivateOrReservedIp,
  safeFetchImage,
  safeFetchWithRedirects,
  SsrfBlockedError,
} from "../ssrf";
import { detectStore, inferCategory } from "../stores";
import {
  canonicalizeUrl,
  extractUrlFromSharePayload,
  titleFromUrlSlug,
} from "../url";

describe("extractUrlFromSharePayload", () => {
  it("extracts embedded URL and title hint from Android share text", () => {
    const res = extractUrlFromSharePayload({
      text: "Check out this Blue Linen Shirt https://amzn.in/d/abc123",
    });
    expect(res.extractedUrl).toBe("https://amzn.in/d/abc123");
    expect(res.shareTitleHint).toBe("Blue Linen Shirt");
  });

  it("prefers direct valid http/https url param", () => {
    const res = extractUrlFromSharePayload({
      url: "https://www.myntra.com/shirts/test/123/buy",
      title: "Myntra Shirt",
    });
    expect(res.extractedUrl).toBe("https://www.myntra.com/shirts/test/123/buy");
    expect(res.shareTitleHint).toBe("Myntra Shirt");
  });

  it("rejects non-http protocols", () => {
    const res = extractUrlFromSharePayload({
      url: "javascript:alert(1)",
      text: "not a link",
    });
    expect(res.extractedUrl).toBeNull();
  });

  it("extracts schemeless bare domain URLs while rejecting forbidden schemes and plain filenames", () => {
    expect(
      extractUrlFromSharePayload({
        url: "www.amazon.in/dp/B0CHX1W1XY",
      }).extractedUrl
    ).toBe("https://www.amazon.in/dp/B0CHX1W1XY");

    expect(
      extractUrlFromSharePayload({
        text: "Check out myntra.com/shirts/test/123/buy!",
      }).extractedUrl
    ).toBe("https://myntra.com/shirts/test/123/buy");

    expect(
      extractUrlFromSharePayload({
        url: "javascript:alert(1)",
      }).extractedUrl
    ).toBeNull();
    expect(
      extractUrlFromSharePayload({
        url: "data:text/html,amazon.in/dp/B0CHX1W1XY",
      }).extractedUrl
    ).toBeNull();
    expect(
      extractUrlFromSharePayload({
        url: "ftp://files.example.com/item",
      }).extractedUrl
    ).toBeNull();
    expect(
      extractUrlFromSharePayload({
        text: "Please check image.png for preview",
      }).extractedUrl
    ).toBeNull();
  });

  it("rejects file:, mailto:, vbscript:, and forbidden schemes embedding https://", () => {
    expect(
      extractUrlFromSharePayload({ url: "file:///etc/passwd" }).extractedUrl
    ).toBeNull();
    expect(
      extractUrlFromSharePayload({ url: "mailto:shop@example.com" }).extractedUrl
    ).toBeNull();
    expect(
      extractUrlFromSharePayload({ url: "vbscript:msgbox(1)" }).extractedUrl
    ).toBeNull();
    expect(
      extractUrlFromSharePayload({ url: "data:text/html,https://evil.com" })
        .extractedUrl
    ).toBeNull();
    expect(
      extractUrlFromSharePayload({
        text: "data:text/html,https://evil.com",
      }).extractedUrl
    ).toBeNull();
    expect(
      extractUrlFromSharePayload({
        url: "javascript:location='https://evil.com'",
      }).extractedUrl
    ).toBeNull();
    expect(
      extractUrlFromSharePayload({
        text: "javascript:location='https://evil.com'",
      }).extractedUrl
    ).toBeNull();
    expect(
      extractUrlFromSharePayload({
        text: "file:///etc/passwd",
      }).extractedUrl
    ).toBeNull();
    expect(
      extractUrlFromSharePayload({
        text: "vbscript:msgbox(1)",
      }).extractedUrl
    ).toBeNull();
  });
});

describe("canonicalizeUrl", () => {
  it("strips tracking query parameters", () => {
    const clean = canonicalizeUrl(
      "https://www.myntra.com/shirts/linen-shirt/123/buy?utm_source=app&utm_medium=share&ref=xyz&size=M"
    );
    expect(clean).toBe(
      "https://www.myntra.com/shirts/linen-shirt/123/buy?size=M"
    );
  });

  it("canonicalizes Amazon /dp/ASIN URLs", () => {
    const clean = canonicalizeUrl(
      "https://www.amazon.in/Some-Product-Name/dp/B0C8J9K2L1/ref=sr_1_1?tag=foo&qid=123"
    );
    expect(clean).toBe("https://www.amazon.in/dp/B0C8J9K2L1");
  });

  it("canonicalizes Amazon /gp/product/ASIN URLs", () => {
    const clean = canonicalizeUrl(
      "https://www.amazon.in/gp/product/b0c8j9k2l1/ref=ox_sc_act_title_1?smid=XYZ"
    );
    expect(clean).toBe("https://www.amazon.in/dp/B0C8J9K2L1");
  });

  it("does not truncate 11-char /gp/product/ segments", () => {
    const clean = canonicalizeUrl(
      "https://www.amazon.in/gp/product/B0C8J9K2L1X?tag=foo"
    );
    expect(clean).toBe("https://www.amazon.in/gp/product/B0C8J9K2L1X");
  });

  it("throws on javascript: or data: URLs", () => {
    expect(() => canonicalizeUrl("javascript:alert(1)")).toThrow();
    expect(() => canonicalizeUrl("data:text/html,hi")).toThrow();
  });
});

describe("detectStore", () => {
  it("detects major Indian and global stores including short links", () => {
    expect(detectStore(new URL("https://amzn.in/d/xyz")).storeId).toBe("amazon");
    expect(detectStore(new URL("https://dl.flipkart.com/s/abc")).storeId).toBe(
      "flipkart"
    );
    expect(detectStore(new URL("https://myntr.it/xyz")).storeId).toBe("myntra");
    expect(detectStore(new URL("https://www.ajio.com/p/123")).storeId).toBe(
      "ajio"
    );
    expect(detectStore(new URL("https://www.zara.com/in/en/p")).storeId).toBe(
      "zara"
    );
    expect(detectStore(new URL("https://www2.hm.com/en_in/p")).storeId).toBe(
      "hm"
    );
    expect(detectStore(new URL("https://www.nykaa.com/p")).storeId).toBe(
      "nykaa"
    );
    expect(detectStore(new URL("https://www.meesho.com/p")).storeId).toBe(
      "meesho"
    );
  });

  it("detects Shopify stores from HTML markers", () => {
    const res = detectStore(
      new URL("https://coolbrand.com/products/tee"),
      "<script>Shopify.shop = 'coolbrand.myshopify.com';</script>"
    );
    expect(res.storeId).toBe("shopify");
    expect(res.storeName).toBe("Coolbrand");
  });

  it("falls back to clean capitalized domain name", () => {
    const res = detectStore(new URL("https://www.uniqlo.com/in/en/products/1"));
    expect(res.storeId).toBe("other");
    expect(res.storeName).toBe("Uniqlo");
  });
});

describe("isPrivateOrReservedIp (SSRF guard)", () => {
  it("blocks private, loopback, link-local, and mapped IPv6 addresses", () => {
    expect(isPrivateOrReservedIp("127.0.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("10.0.0.5")).toBe(true);
    expect(isPrivateOrReservedIp("172.16.10.1")).toBe(true);
    expect(isPrivateOrReservedIp("192.168.1.100")).toBe(true);
    expect(isPrivateOrReservedIp("169.254.169.254")).toBe(true);
    expect(isPrivateOrReservedIp("::1")).toBe(true);
    expect(isPrivateOrReservedIp("fc00::1")).toBe(true);
    expect(isPrivateOrReservedIp("fe80::1")).toBe(true);
    expect(isPrivateOrReservedIp("::ffff:127.0.0.1")).toBe(true);
  });

  it("allows public IPv4 addresses", () => {
    expect(isPrivateOrReservedIp("93.184.216.34")).toBe(false);
    expect(isPrivateOrReservedIp("8.8.8.8")).toBe(false);
  });

  it("blocks bracketed private/loopback IPv6 URLs in assertSafePublicUrl", async () => {
    await expect(
      assertSafePublicUrl("http://[::1]:8080/admin")
    ).rejects.toThrow(SsrfBlockedError);
    await expect(
      assertSafePublicUrl("http://[::ffff:127.0.0.1]/secret")
    ).rejects.toThrow(SsrfBlockedError);
    await expect(
      assertSafePublicUrl("http://[fe80::1]/meta")
    ).rejects.toThrow(SsrfBlockedError);
    await expect(
      assertSafePublicUrl("https://93.184.216.34/product")
    ).resolves.toBeInstanceOf(URL);
  });
});

describe("parseProductHtml", () => {
  it("extracts JSON-LD Product metadata cleanly", () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "Product",
              "name": "Blue Linen Shirt - Buy Online at Myntra",
              "brand": { "@type": "Brand", "name": "Rare Rabbit" },
              "image": ["https://cdn.example.com/shirt.jpg"],
              "offers": { "@type": "Offer", "price": "2,499", "priceCurrency": "INR" }
            }
          </script>
        </head>
      </html>
    `;
    const url = new URL("https://www.myntra.com/shirts/rare-rabbit/123/buy");
    const parsed = parseProductHtml(html, url, url.toString());

    expect(parsed.storeId).toBe("myntra");
    expect(parsed.title).toBe("Blue Linen Shirt");
    expect(parsed.brand).toBe("Rare Rabbit");
    expect(parsed.imageUrl).toBe("https://cdn.example.com/shirt.jpg");
    expect(parsed.priceAmount).toBe(2499);
    expect(parsed.currency).toBe("INR");
    expect(parsed.category).toBe("clothing");
    expect(parsed.fallbackUsed).toBe(false);
  });

  it("falls back to OpenGraph tags when JSON-LD is absent", () => {
    const html = `
      <html>
        <head>
          <meta property="og:title" content="Classic White Sneakers" />
          <meta property="og:image" content="/images/sneaker.png" />
          <meta property="product:price:amount" content="49.99" />
          <meta property="product:price:currency" content="USD" />
        </head>
      </html>
    `;
    const url = new URL("https://shop.example.com/products/white-sneakers");
    const parsed = parseProductHtml(html, url, url.toString());

    expect(parsed.title).toBe("Classic White Sneakers");
    expect(parsed.imageUrl).toBe("https://shop.example.com/images/sneaker.png");
    expect(parsed.priceAmount).toBe(49.99);
    expect(parsed.currency).toBe("USD");
    expect(parsed.category).toBe("footwear");
    expect(parsed.fallbackUsed).toBe(false);
  });

  it("rejects bot-wall titles and falls back to shareTitleHint or URL slug", () => {
    const html = `<html><head><title>Access Denied</title></head></html>`;
    const url = new URL(
      "https://www.zara.com/in/en/textured-cotton-overshirt-p04387321.html"
    );
    const parsed = parseProductHtml(
      html,
      url,
      url.toString(),
      "Textured Overshirt"
    );

    expect(parsed.title).toBe("Textured Overshirt");
    expect(parsed.fallbackUsed).toBe(true);

    const slugTitle = titleFromUrlSlug(url);
    expect(slugTitle.toLowerCase()).toContain("textured cotton overshirt");
  });

  it("rejects bare store-name interstitial titles while preserving real brand-prefixed products", () => {
    const amzInterstitial = `<html><head><title>Amazon.in</title></head><body></body></html>`;
    const amzUrl = new URL("https://www.amazon.in/dp/B09G9BL5CP");
    const amzParsed = parseProductHtml(amzInterstitial, amzUrl, amzUrl.toString());
    expect(amzParsed.fallbackUsed).toBe(true);
    expect(amzParsed.title).not.toBe("Amazon.in");

    const fkInterstitial = `<html><head><title>Flipkart.com: Online Shopping India</title></head><body></body></html>`;
    const fkUrl = new URL("https://www.flipkart.com/apple-iphone-15/p/itm123");
    const fkParsed = parseProductHtml(fkInterstitial, fkUrl, fkUrl.toString());
    expect(fkParsed.fallbackUsed).toBe(true);

    const realProduct = `<html><head><title>Amazon Basics USB-C Cable</title></head><body><span id="productTitle">Amazon Basics USB-C Cable</span></body></html>`;
    const realParsed = parseProductHtml(realProduct, amzUrl, amzUrl.toString());
    expect(realParsed.fallbackUsed).toBe(false);
    expect(realParsed.title).toBe("Amazon Basics USB-C Cable");
  });

  it("prefers Amazon .a-price-whole over decimal-less .a-offscreen to prevent 100x price inflation", () => {
    const html = `
      <html>
        <body>
          <span id="productTitle">Apple iPhone 13 (128GB) - Blue</span>
          <div id="corePriceDisplay_desktop_feature_div">
            <span class="a-price">
              <span class="a-offscreen">₹74,99000</span>
              <span class="a-price-symbol">₹</span>
              <span class="a-price-whole">74,990.</span>
              <span class="a-price-fraction">00</span>
            </span>
          </div>
        </body>
      </html>
    `;
    const url = new URL("https://www.amazon.in/dp/B09G9BL5CP");
    const parsed = parseProductHtml(html, url, url.toString());

    expect(parsed.priceAmount).toBe(74990);
    expect(parsed.currency).toBe("INR");

    const usdFractionalHtml = `
      <html>
        <body>
          <span id="productTitle">USB-C Hub</span>
          <div id="corePrice_feature_div">
            <span class="a-price">
              <span class="a-offscreen">$1999</span>
              <span class="a-price-symbol">$</span>
              <span class="a-price-whole">19.</span>
              <span class="a-price-fraction">99</span>
            </span>
          </div>
        </body>
      </html>
    `;
    const usdUrl = new URL("https://www.amazon.com/dp/B000123456");
    const usdParsed = parseProductHtml(usdFractionalHtml, usdUrl, usdUrl.toString());
    expect(usdParsed.priceAmount).toBe(19.99);
    expect(usdParsed.currency).toBe("USD");
  });

  it("extracts Amazon DOM product title, brand, high-res image, and active price", () => {
    const html = `
      <html>
        <head><title>Amazon.in</title></head>
        <body>
          <span id="productTitle">  Sony WH-1000XM5 Wireless Noise Cancelling Headphones  </span>
          <a id="bylineInfo">Visit the Sony Store</a>
          <img
            id="landingImage"
            src="http://m.media-amazon.com/images/I/lowres.jpg"
            data-old-hires="http://m.media-amazon.com/images/I/71o8Q5XJS5L._SL1500_.jpg"
          />
          <div id="corePriceDisplay_desktop_feature_div">
            <span class="a-price a-text-price">
              <span class="a-offscreen">₹34,990.00</span>
            </span>
            <span class="a-price">
              <span class="a-offscreen">₹29,990.00</span>
              <span class="a-price-whole">29,990</span>
            </span>
          </div>
        </body>
      </html>
    `;
    const url = new URL("https://www.amazon.in/dp/B09XS7JWHH");
    const parsed = parseProductHtml(html, url, url.toString());

    expect(parsed.storeId).toBe("amazon");
    expect(parsed.title).toBe(
      "Sony WH-1000XM5 Wireless Noise Cancelling Headphones"
    );
    expect(parsed.brand).toBe("Sony");
    expect(parsed.imageUrl).toBe(
      "https://m.media-amazon.com/images/I/71o8Q5XJS5L._SL1500_.jpg"
    );
    expect(parsed.priceAmount).toBe(29990);
    expect(parsed.currency).toBe("INR");
    expect(parsed.category).toBe("electronics");
    expect(parsed.fallbackUsed).toBe(false);
  });

  it("extracts Myntra window.__myx pdpData and expands template image URLs with https upgrade", () => {
    const html = `
      <html>
        <head><title>Buy Roadster Shirt Online - Myntra</title></head>
        <body>
          <script>
            window.__myx = {
              "pdpData": {
                "name": "Roadster Men Navy Blue Checked Casual Shirt",
                "brand": { "name": "Roadster" },
                "price": { "discounted": 799, "mrp": 1999 },
                "media": {
                  "albums": [
                    {
                      "images": [
                        {
                          "src": "http://assets.myntassets.com/h_($height),q_($qualityPercentage),w_($width)/v1/assets/images/2275365/2018/3/21/shirt.jpg"
                        }
                      ]
                    }
                  ]
                }
              }
            };
          </script>
        </body>
      </html>
    `;
    const url = new URL(
      "https://www.myntra.com/shirts/roadster/roadster-men-navy-blue-checked-casual-shirt/2275365/buy"
    );
    const parsed = parseProductHtml(html, url, url.toString());

    expect(parsed.storeId).toBe("myntra");
    expect(parsed.title).toBe("Roadster Men Navy Blue Checked Casual Shirt");
    expect(parsed.brand).toBe("Roadster");
    expect(parsed.priceAmount).toBe(799);
    expect(parsed.currency).toBe("INR");
    expect(parsed.imageUrl).toBe(
      "https://assets.myntassets.com/h_720,q_85,w_540/v1/assets/images/2275365/2018/3/21/shirt.jpg"
    );
    expect(parsed.category).toBe("clothing");
    expect(parsed.fallbackUsed).toBe(false);
  });

  it("extracts Flipkart nested array JSON-LD Product metadata and upgrades CDN image to https", () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">
            [
              [
                {
                  "@context": "http://schema.org",
                  "@type": "BreadcrumbList",
                  "itemListElement": []
                },
                {
                  "@context": "http://schema.org",
                  "@type": "Product",
                  "name": "Apple iPhone 15 (Black, 128 GB) - Flipkart.com",
                  "brand": { "@type": "Brand", "name": "Apple" },
                  "image": "http://rukminim2.flixcart.com/image/832/832/xif0q/mobile/iphone15.jpeg",
                  "offers": {
                    "@type": "Offer",
                    "price": 65999,
                    "priceCurrency": "INR"
                  }
                }
              ]
            ]
          </script>
        </head>
      </html>
    `;
    const url = new URL(
      "https://www.flipkart.com/apple-iphone-15-black-128-gb/p/itm6ac6485515ae4"
    );
    const parsed = parseProductHtml(html, url, url.toString());

    expect(parsed.storeId).toBe("flipkart");
    expect(parsed.title).toBe("Apple iPhone 15 (Black, 128 GB)");
    expect(parsed.brand).toBe("Apple");
    expect(parsed.imageUrl).toBe(
      "https://rukminim2.flixcart.com/image/832/832/xif0q/mobile/iphone15.jpeg"
    );
    expect(parsed.priceAmount).toBe(65999);
    expect(parsed.currency).toBe("INR");
    expect(parsed.fallbackUsed).toBe(false);
  });

  it("ignores placeholder data: and grey-pixel.gif in Amazon #landingImage and picks highest-res data-a-dynamic-image", () => {
    const htmlData = `
      <html>
        <body>
          <span id="productTitle">Kindle Paperwhite</span>
          <img
            id="landingImage"
            src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
            data-a-dynamic-image='{"https://m.media-amazon.com/images/I/small.jpg":[300,300],"https://m.media-amazon.com/images/I/large.jpg":[1500,1500]}'
          />
        </body>
      </html>
    `;
    const url = new URL("https://www.amazon.in/dp/B09TMN58KL");
    const parsedData = parseProductHtml(htmlData, url, url.toString());
    expect(parsedData.imageUrl).toBe(
      "https://m.media-amazon.com/images/I/large.jpg"
    );

    const htmlGrey = `
      <html>
        <body>
          <span id="productTitle">Kindle Paperwhite</span>
          <img
            id="landingImage"
            src="https://m.media-amazon.com/images/G/01/grey-pixel.gif"
            data-a-dynamic-image='{"https://m.media-amazon.com/images/I/med.jpg":[600,800],"https://m.media-amazon.com/images/I/xl.jpg":[1200,1600]}'
          />
        </body>
      </html>
    `;
    const parsedGrey = parseProductHtml(htmlGrey, url, url.toString());
    expect(parsedGrey.imageUrl).toBe(
      "https://m.media-amazon.com/images/I/xl.jpg"
    );
  });

  it("upgrades Flipkart http://rukmini1.flixcart.com image URLs to https", () => {
    const html = `
      <html>
        <head>
          <meta property="og:title" content="Noise ColorFit Smartwatch" />
          <meta property="og:image:url" content="http://rukmini1.flixcart.com/image/416/416/watch.jpeg" />
        </head>
      </html>
    `;
    const url = new URL("https://www.flipkart.com/noise-watch/p/itm123");
    const parsed = parseProductHtml(html, url, url.toString());
    expect(parsed.imageUrl).toBe(
      "https://rukmini1.flixcart.com/image/416/416/watch.jpeg"
    );
  });

  it("extracts Myntra window.__myx JSON even when product description contains };", () => {
    const html = `
      <html>
        <head><title>Myntra</title></head>
        <body>
          <script>
            window.__myx = {
              "pdpData": {
                "name": "H&M Relaxed Fit Cotton T-Shirt",
                "productDetails": [{ "description": "Soft jersey }; 100% cotton }; machine wash" }],
                "brand": { "name": "H&M" },
                "price": { "discounted": 699, "mrp": 799 },
                "media": {
                  "albums": [
                    { "images": [{ "src": "http://assets.myntassets.com/v1/assets/images/tee.jpg" }] }
                  ]
                }
              }
            };
          </script>
        </body>
      </html>
    `;
    const url = new URL("https://www.myntra.com/tshirts/hm/tee/999/buy");
    const parsed = parseProductHtml(html, url, url.toString());
    expect(parsed.title).toBe("H&M Relaxed Fit Cotton T-Shirt");
    expect(parsed.brand).toBe("H&M");
    expect(parsed.priceAmount).toBe(699);
    expect(parsed.imageUrl).toBe(
      "https://assets.myntassets.com/v1/assets/images/tee.jpg"
    );
    expect(parsed.fallbackUsed).toBe(false);
  });

  it("extracts JSON-LD ProductGroup with hasVariant and AggregateOffer", () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "ProductGroup",
              "name": "Linen Blend Oversized Shirt - H&M",
              "brand": { "@type": "Brand", "name": "H&M" },
              "hasVariant": [
                {
                  "@type": "Product",
                  "image": "http://image.hm.com/assets/hm/shirt.jpg",
                  "offers": {
                    "@type": "AggregateOffer",
                    "lowPrice": "1999",
                    "highPrice": "2499",
                    "priceCurrency": "INR"
                  }
                }
              ]
            }
          </script>
        </head>
      </html>
    `;
    const url = new URL("https://www2.hm.com/en_in/productpage.12345.html");
    const parsed = parseProductHtml(html, url, url.toString());
    expect(parsed.storeId).toBe("hm");
    expect(parsed.title).toBe("Linen Blend Oversized Shirt");
    expect(parsed.brand).toBe("H&M");
    expect(parsed.imageUrl).toBe("https://image.hm.com/assets/hm/shirt.jpg");
    expect(parsed.priceAmount).toBe(1999);
    expect(parsed.currency).toBe("INR");
    expect(parsed.fallbackUsed).toBe(false);
  });

  it("rejects &nbsp;, 503 error, and Zara search engine bot-wall titles", () => {
    const url = new URL("https://www.zara.com/in/en/wool-coat-p12345.html");

    const nbspParsed = parseProductHtml(
      "<html><head><title>&nbsp;</title></head></html>",
      url,
      url.toString()
    );
    expect(nbspParsed.fallbackUsed).toBe(true);

    const err503Parsed = parseProductHtml(
      "<html><head><title>503 - Service Unavailable Error</title></head></html>",
      url,
      url.toString()
    );
    expect(err503Parsed.fallbackUsed).toBe(true);

    const zaraSearchParsed = parseProductHtml(
      "<html><head><title>Search engine | ZARA India</title></head></html>",
      url,
      url.toString()
    );
    expect(zaraSearchParsed.fallbackUsed).toBe(true);
  });

  it("extracts product data from __NEXT_DATA__ while ignoring navigation/category items", () => {
    const html = `
      <html>
        <head><title>Nykaa</title></head>
        <body>
          <script id="__NEXT_DATA__" type="application/json">
            {
              "props": {
                "pageProps": {
                  "navigation": [
                    { "title": "Makeup", "image": "https://images-static.nykaa.com/nav-makeup.jpg", "children": [] }
                  ],
                  "product": {
                    "name": "Nykaa Matte To Last Liquid Lipstick",
                    "brand": { "name": "Nykaa Cosmetics" },
                    "discountedPrice": 549,
                    "imageUrl": "http://images-static.nykaa.com/media/lipstick.jpg"
                  }
                }
              }
            }
          </script>
        </body>
      </html>
    `;
    const url = new URL("https://www.nykaa.com/nykaa-matte-lipstick/p/12345");
    const parsed = parseProductHtml(html, url, url.toString());
    expect(parsed.storeId).toBe("nykaa");
    expect(parsed.title).toBe("Nykaa Matte To Last Liquid Lipstick");
    expect(parsed.brand).toBe("Nykaa Cosmetics");
    expect(parsed.priceAmount).toBe(549);
    expect(parsed.imageUrl).toBe(
      "https://images-static.nykaa.com/media/lipstick.jpg"
    );
    expect(parsed.fallbackUsed).toBe(false);
  });
});

describe("inferCategory", () => {
  it("classifies common product categories", () => {
    expect(inferCategory("Slim Fit Linen Shirt")).toBe("clothing");
    expect(inferCategory("Running Sneakers UK 9")).toBe("footwear");
    expect(inferCategory("Wireless Noise Cancelling Headphones")).toBe(
      "electronics"
    );
    expect(inferCategory("Organic Cotton Canvas Tote Bag")).toBe("accessories");
    expect(inferCategory("Architect Aluminum Desk Lamp")).toBe("home");
    expect(inferCategory("Unknown Mystery Object")).toBe("other");
  });
});

describe("ssrf fetch helpers", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("retries safeFetchImage once with Referer on 403", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 403 }))
      .mockResolvedValueOnce(
        new Response(new Uint8Array([1, 2, 3]), {
          status: 200,
          headers: { "content-type": "image/jpeg" },
        })
      );

    const result = await safeFetchImage("https://93.184.216.34/img/test.jpg");
    expect(result.contentType).toBe("image/jpeg");
    expect(result.buffer).toEqual(new Uint8Array([1, 2, 3]));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const secondHeaders = fetchMock.mock.calls[1][1]?.headers as Record<
      string,
      string
    >;
    expect(secondHeaders.Referer).toBe("https://93.184.216.34/");
  });

  it("preserves cookies across same-host redirect hops in safeFetchWithRedirects", async () => {
    const headers1 = new Headers({
      location: "https://93.184.216.34/dp/B09G9BL5CP",
    });
    headers1.append("set-cookie", "session=abc123; Path=/; HttpOnly");

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(null, { status: 302, headers: headers1 })
      )
      .mockResolvedValueOnce(
        new Response("<html><title>Product</title></html>", { status: 200 })
      );

    const res = await safeFetchWithRedirects("https://93.184.216.34/short");
    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const secondHeaders = fetchMock.mock.calls[1][1]?.headers as Record<
      string,
      string
    >;
    expect(secondHeaders.Cookie).toBe("session=abc123");
  });

  it("isolates cookies across domains including multi-label public suffixes like .com.au", async () => {
    vi.spyOn(dns.promises, "lookup").mockResolvedValue([
      { address: "93.184.216.34", family: 4 },
    ] as never);

    // Case 1: store-a.com -> evil.com receives neither host-only nor Domain= cookies
    const h1 = new Headers({ location: "https://evil.com/landing" });
    h1.append("set-cookie", "hostonly=1; Path=/");
    h1.append("set-cookie", "dom=2; Domain=.store-a.com; Path=/");

    const fetchMock1 = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 302, headers: h1 }))
      .mockResolvedValueOnce(new Response("<html></html>", { status: 200 }));

    await safeFetchWithRedirects("https://store-a.com/start");
    const evilHeaders1 = fetchMock1.mock.calls[1][1]?.headers as Record<
      string,
      string
    >;
    expect(evilHeaders1.Cookie).toBeUndefined();

    vi.restoreAllMocks();
    vi.spyOn(dns.promises, "lookup").mockResolvedValue([
      { address: "93.184.216.34", family: 4 },
    ] as never);

    // Case 2: www.store-a.com.au -> evil.com.au (rejects Domain=.com.au too) and subdomain match
    const h2 = new Headers({ location: "https://evil.com.au/steal" });
    h2.append("set-cookie", "hostonly=1; Path=/");
    h2.append("set-cookie", "store=2; Domain=.store-a.com.au; Path=/");
    h2.append("set-cookie", "pubsuffix=3; Domain=.com.au; Path=/");

    const h3 = new Headers({ location: "https://shop.store-a.com.au/item" });

    const fetchMock2 = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(null, { status: 302, headers: h2 }))
      .mockResolvedValueOnce(new Response(null, { status: 302, headers: h3 }))
      .mockResolvedValueOnce(new Response("<html></html>", { status: 200 }));

    await safeFetchWithRedirects("https://www.store-a.com.au/start");
    const evilAuHeaders = fetchMock2.mock.calls[1][1]?.headers as Record<
      string,
      string
    >;
    expect(evilAuHeaders.Cookie).toBeUndefined();

    const subAuHeaders = fetchMock2.mock.calls[2][1]?.headers as Record<
      string,
      string
    >;
    expect(subAuHeaders.Cookie).toBe("store=2");
  });

  it("blocks redirects to loopback/private IPs in safeFetchWithRedirects and safeFetchImage", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { location: "http://127.0.0.1/secret" },
        })
      )
      .mockResolvedValueOnce(
        new Response(null, {
          status: 302,
          headers: { location: "http://[::1]/img.jpg" },
        })
      );

    await expect(
      safeFetchWithRedirects("https://93.184.216.34/redir")
    ).rejects.toThrow(SsrfBlockedError);

    await expect(
      safeFetchImage("https://93.184.216.34/img-redir")
    ).rejects.toThrow(SsrfBlockedError);
  });
});

describe("rich product details extraction & merging", () => {
  it("extracts rich Amazon DOM details (MRP, rating, availability, variants, highlights, specs, description)", () => {
    const html = `
      <html>
        <body>
          <span id="productTitle">Sony WH-1000XM5 Wireless Headphones</span>
          <a id="bylineInfo">Visit the Sony Store</a>
          <img id="landingImage" src="https://m.media-amazon.com/images/I/sony.jpg" />
          <div id="corePriceDisplay_desktop_feature_div">
            <span class="a-price a-text-price"><span class="a-offscreen">₹34,990.00</span></span>
            <span class="a-price"><span class="a-price-whole">29,990</span></span>
          </div>
          <span id="acrPopover" title="4.6 out of 5 stars"><span class="a-size-base">4.6</span></span>
          <span id="acrCustomerReviewText">12,345 ratings</span>
          <div id="availability"><span>In stock</span></div>
          <div id="variation_color_name"><span class="selection">Midnight Blue</span></div>
          <div id="variation_size_name">
            <span class="selection">Standard</span>
            <ul>
              <li><span class="a-button-text">Standard</span></li>
              <li><span class="a-button-text">With Case</span></li>
            </ul>
          </div>
          <div id="feature-bullets">
            <ul>
              <li><span class="a-list-item">Industry-leading noise cancellation with 8 microphones</span></li>
              <li><span class="a-list-item">Up to 30 hours of battery life with quick charging</span></li>
              <li><span class="a-list-item">Make sure this fits by entering your model number</span></li>
            </ul>
          </div>
          <div id="productOverview_feature_div">
            <table>
              <tr><td>Brand</td><td>Sony</td></tr>
              <tr><td>Connectivity</td><td>Bluetooth 5.2</td></tr>
            </table>
          </div>
          <table id="productDetails_techSpec_section_1">
            <tr><th>Driver Size</th><td>30mm</td></tr>
            <tr><th>ASIN</th><td>B09XS7JWHH</td></tr>
          </table>
          <div id="productDescription"><p>Crystal clear hands-free calling with four beamforming microphones.</p></div>
        </body>
      </html>
    `;
    const url = new URL("https://www.amazon.in/dp/B09XS7JWHH");
    const parsed = parseProductHtml(html, url, url.toString());

    expect(parsed.priceAmount).toBe(29990);
    expect(parsed.originalPrice).toBe(34990);
    expect(parsed.rating).toBe(4.6);
    expect(parsed.reviewCount).toBe(12345);
    expect(parsed.availability).toBe("In Stock");
    expect(parsed.color).toBe("Midnight Blue");
    expect(parsed.size).toBe("Standard");
    expect(parsed.availableSizes).toEqual(["Standard", "With Case"]);
    expect(parsed.highlights).toEqual([
      "Industry-leading noise cancellation with 8 microphones",
      "Up to 30 hours of battery life with quick charging",
    ]);
    expect(parsed.specs).toEqual([
      { label: "Brand", value: "Sony" },
      { label: "Connectivity", value: "Bluetooth 5.2" },
      { label: "Driver Size", value: "30mm" },
    ]);
    expect(parsed.description).toBe(
      "Crystal clear hands-free calling with four beamforming microphones."
    );
    expect(parsed.images).toEqual([
      "https://m.media-amazon.com/images/I/sony.jpg",
    ]);
  });

  it("extracts rich Myntra window.__myx details (MRP, ratings, color, sizes, articleAttributes, productDetails, gallery)", () => {
    const html = `
      <html>
        <body>
          <script>
            window.__myx = {
              "pdpData": {
                "name": "Rare Rabbit Men Linen Shirt",
                "brand": { "name": "Rare Rabbit" },
                "baseColour": "Sky Blue",
                "price": { "discounted": 2799, "mrp": 3499 },
                "ratings": { "averageRating": 4.42, "totalCount": 318 },
                "sizes": [
                  { "label": "S", "available": true },
                  { "label": "M", "available": true },
                  { "label": "L", "available": false }
                ],
                "articleAttributes": {
                  "Fabric": "Linen",
                  "Fit": "Relaxed Fit"
                },
                "productDetails": [
                  { "title": "Product Details", "description": "<ul><li>Solid casual linen shirt</li><li>Spread collar and curved hem</li></ul>" },
                  { "title": "Material & Care", "description": "100% Linen, Machine Wash" }
                ],
                "media": {
                  "albums": [
                    {
                      "images": [
                        { "src": "http://assets.myntassets.com/v1/img1.jpg" },
                        { "src": "http://assets.myntassets.com/v1/img2.jpg" }
                      ]
                    }
                  ]
                }
              }
            };
          </script>
        </body>
      </html>
    `;
    const url = new URL("https://www.myntra.com/shirts/rare-rabbit/123/buy");
    const parsed = parseProductHtml(html, url, url.toString());

    expect(parsed.priceAmount).toBe(2799);
    expect(parsed.originalPrice).toBe(3499);
    expect(parsed.rating).toBe(4.4);
    expect(parsed.reviewCount).toBe(318);
    expect(parsed.color).toBe("Sky Blue");
    expect(parsed.availableSizes).toEqual(["S", "M"]);
    expect(parsed.specs).toEqual([
      { label: "Fabric", value: "Linen" },
      { label: "Fit", value: "Relaxed Fit" },
      { label: "Material & Care", value: "100% Linen, Machine Wash" },
    ]);
    expect(parsed.highlights).toEqual([
      "Solid casual linen shirt",
      "Spread collar and curved hem",
    ]);
    expect(parsed.images).toEqual([
      "https://assets.myntassets.com/v1/img1.jpg",
      "https://assets.myntassets.com/v1/img2.jpg",
    ]);
  });

  it("extracts rich JSON-LD details (description, color, additionalProperty, aggregateRating, availability, images)", () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@type": "Product",
              "name": "Canvas Carryall Tote",
              "brand": { "@type": "Brand", "name": "Muji" },
              "description": "Heavyweight organic cotton tote bag for daily use.",
              "color": "Natural",
              "image": [
                "https://cdn.example.com/tote-1.jpg",
                "https://cdn.example.com/tote-2.jpg"
              ],
              "additionalProperty": [
                { "@type": "PropertyValue", "name": "Material", "value": "Organic Cotton" },
                { "@type": "PropertyValue", "name": "Capacity", "value": "18L" }
              ],
              "aggregateRating": {
                "@type": "AggregateRating",
                "ratingValue": "4.7",
                "reviewCount": "509"
              },
              "offers": {
                "@type": "Offer",
                "price": "1490",
                "priceCurrency": "INR",
                "availability": "https://schema.org/InStock"
              }
            }
          </script>
        </head>
      </html>
    `;
    const url = new URL("https://www.ajio.com/muji-tote/p/123");
    const parsed = parseProductHtml(html, url, url.toString());

    expect(parsed.description).toBe(
      "Heavyweight organic cotton tote bag for daily use."
    );
    expect(parsed.color).toBe("Natural");
    expect(parsed.rating).toBe(4.7);
    expect(parsed.reviewCount).toBe(509);
    expect(parsed.availability).toBe("In Stock");
    expect(parsed.specs).toEqual([
      { label: "Material", value: "Organic Cotton" },
      { label: "Capacity", value: "18L" },
    ]);
    expect(parsed.images).toEqual([
      "https://cdn.example.com/tote-1.jpg",
      "https://cdn.example.com/tote-2.jpg",
    ]);
  });

  it("merges rich details across primary and secondary resolved payloads", () => {
    const primary = parseProductHtml(
      `<html><head><meta property="og:title" content="Linen Shirt" /></head></html>`,
      new URL("https://www.myntra.com/shirts/123/buy"),
      "https://www.myntra.com/shirts/123/buy"
    );
    const secondary = parseProductHtml(
      `<html><body><script>window.__myx={"pdpData":{"name":"Linen Shirt","price":{"discounted":1999,"mrp":2999},"baseColour":"Ecru","ratings":{"averageRating":4.5,"totalCount":80},"articleAttributes":{"Fabric":"Linen"},"media":{"albums":[{"images":[{"src":"https://assets.myntassets.com/v1/shirt.jpg"}]}]}}};</script></body></html>`,
      new URL("https://www.myntra.com/shirts/123/buy"),
      "https://www.myntra.com/shirts/123/buy"
    );

    const merged = mergeResolved(primary, secondary);
    expect(merged.priceAmount).toBe(1999);
    expect(merged.originalPrice).toBe(2999);
    expect(merged.color).toBe("Ecru");
    expect(merged.rating).toBe(4.5);
    expect(merged.reviewCount).toBe(80);
    expect(merged.specs).toEqual([{ label: "Fabric", value: "Linen" }]);
    expect(merged.images).toEqual([
      "https://assets.myntassets.com/v1/shirt.jpg",
    ]);
  });
});
