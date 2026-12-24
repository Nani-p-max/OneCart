export type StoreId =
  | "amazon"
  | "flipkart"
  | "myntra"
  | "ajio"
  | "zara"
  | "hm"
  | "nykaa"
  | "meesho"
  | "shopify"
  | "other";

export type ItemStatus = "in_cart" | "saved" | "bought" | "dropped";

export type ItemCategory =
  | "clothing"
  | "footwear"
  | "electronics"
  | "accessories"
  | "beauty"
  | "home"
  | "other";

export interface ProductSpec {
  label: string;
  value: string;
}

export interface CartItem {
  id: string;
  rawUrl: string;
  canonicalUrl: string;
  storeId: StoreId;
  storeName: string;
  storeDomain: string;
  title: string;
  brand?: string;
  imageUrl?: string;
  images?: string[];
  priceAmount?: number;
  originalPrice?: number;
  currency: string;
  size?: string;
  availableSizes?: string[];
  color?: string;
  category: ItemCategory;
  status: ItemStatus;
  description?: string;
  rating?: number;
  reviewCount?: number;
  availability?: string;
  highlights?: string[];
  specs?: ProductSpec[];
  detailsFetchedAt?: number;
  notes?: string;
  isSample?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface ResolvedProduct {
  rawUrl: string;
  canonicalUrl: string;
  storeId: StoreId;
  storeName: string;
  storeDomain: string;
  title: string;
  brand?: string;
  imageUrl?: string;
  images?: string[];
  priceAmount?: number;
  originalPrice?: number;
  currency: string;
  size?: string;
  availableSizes?: string[];
  color?: string;
  category: ItemCategory;
  description?: string;
  rating?: number;
  reviewCount?: number;
  availability?: string;
  highlights?: string[];
  specs?: ProductSpec[];
  fallbackUsed: boolean;
}

export interface StoreInfo {
  storeId: StoreId;
  storeName: string;
  storeDomain: string;
}
