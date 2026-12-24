# OneCart

## Problem
Shoppers add items to carts across many different e-commerce platforms (Amazon, Flipkart, Myntra, Ajio, Zara, H&M, Nykaa, Meesho, Shopify stores) and forget which app holds the item they wanted to buy.

## Solution
A link-first Progressive Web App (PWA) with zero browser-extension overhead:
- Capture items via Android Web Share Target (`Share -> OneCart`), 1-tap clipboard paste (iOS/Desktop), or `/share` route.
- Unwrap short links, strip tracking parameters, detect store & category, and extract metadata with a resilient 3-tier fallback (`JSON-LD` -> `OpenGraph` -> `share_text` -> `URL slug`) so saving never fails.
- Store locally in IndexedDB (Dexie) for instant offline recall and 1-tap deep-linking back to the originating store.

## Platform Trade-Offs
- **Android**: Full OS Share Sheet integration via `manifest.webmanifest` `share_target`.
- **iOS / Desktop**: 1-tap clipboard paste in the Quick-Add bar (plus clear "How to share" guidance).
