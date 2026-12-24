"use client";

import { BerniceCartBox } from "@/components/boxes/BerniceCartBox";
import type { CartItem } from "@/lib/types";

export function ProductCard3D({
  item,
  index,
  onInspect,
}: {
  item: CartItem;
  index: number;
  onInspect: (item: CartItem) => void;
}) {
  return <BerniceCartBox item={item} index={index} onInspect={onInspect} />;
}
