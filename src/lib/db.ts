import Dexie, { type EntityTable } from "dexie";
import type { CartItem } from "./types";

class OneCartDB extends Dexie {
  items!: EntityTable<CartItem, "id">;

  constructor() {
    super("OneCartDB");
    this.version(1).stores({
      items: "id, canonicalUrl, storeId, category, status, createdAt",
    });
  }
}

export const db = new OneCartDB();

export async function addOrCheckDuplicate(
  item: CartItem
): Promise<{ saved: CartItem; isDuplicate: boolean }> {
  const existing = await db.items
    .where("canonicalUrl")
    .equals(item.canonicalUrl)
    .first();

  if (existing) {
    return { saved: existing, isDuplicate: true };
  }

  await db.items.add(item);
  return { saved: item, isDuplicate: false };
}

export async function updateCartItem(
  id: string,
  patch: Partial<Omit<CartItem, "id" | "createdAt">>
): Promise<void> {
  await db.items.update(id, {
    ...patch,
    updatedAt: Date.now(),
  });
}

export async function deleteCartItem(id: string): Promise<void> {
  await db.items.delete(id);
}

export async function restoreCartItem(item: CartItem): Promise<void> {
  await db.items.put(item);
}

export async function clearAllItems(): Promise<void> {
  await db.items.clear();
}
