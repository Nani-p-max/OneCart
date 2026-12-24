export function formatPrice(
  amount: number | undefined,
  currency = "INR"
): string {
  if (amount === undefined || !Number.isFinite(amount)) return "—";
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export function formatRelativeAge(timestamp: number): string {
  const diffMs = Math.max(0, Date.now() - timestamp);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

export const CATEGORY_LABELS: Record<string, string> = {
  clothing: "Clothing",
  footwear: "Footwear",
  electronics: "Electronics",
  accessories: "Accessories",
  beauty: "Beauty",
  home: "Home",
  other: "Other",
};

export const STATUS_LABELS: Record<string, string> = {
  in_cart: "In cart",
  saved: "Saved",
  bought: "Bought",
  dropped: "Dropped",
};
