import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Box,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Copy,
  Download,
  ExternalLink,
  Footprints,
  Gift,
  HelpCircle,
  Home,
  Laptop,
  Layers,
  Loader2,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCw,
  Search,
  Share2,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  Volume2,
  VolumeX,
  Watch,
  X,
  type LucideIcon,
} from "lucide-react";

export type IconName =
  | "arrow-down"
  | "arrow-left"
  | "arrow-right"
  | "arrow-up-right"
  | "box"
  | "check"
  | "check-circle"
  | "chevron-left"
  | "chevron-right"
  | "clipboard"
  | "copy"
  | "download"
  | "external-link"
  | "footprints"
  | "gift"
  | "help"
  | "home"
  | "laptop"
  | "layers"
  | "loader"
  | "package"
  | "pencil"
  | "plus"
  | "refresh"
  | "rotate-cw"
  | "search"
  | "share"
  | "shield-check"
  | "shirt"
  | "shopping-bag"
  | "sliders"
  | "sparkles"
  | "star"
  | "trash"
  | "volume-2"
  | "volume-x"
  | "watch"
  | "x";

export type IconSize = "xs" | "sm" | "md" | "lg" | "xl";

const SIZE_MAP: Record<IconSize, number> = {
  xs: 13,
  sm: 15,
  md: 18,
  lg: 22,
  xl: 26,
};

const ICON_MAP: Record<IconName, LucideIcon> = {
  "arrow-down": ArrowDown,
  "arrow-left": ArrowLeft,
  "arrow-right": ArrowRight,
  "arrow-up-right": ArrowUpRight,
  box: Box,
  check: Check,
  "check-circle": CheckCircle2,
  "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight,
  clipboard: Clipboard,
  copy: Copy,
  download: Download,
  "external-link": ExternalLink,
  footprints: Footprints,
  gift: Gift,
  help: HelpCircle,
  home: Home,
  laptop: Laptop,
  layers: Layers,
  loader: Loader2,
  package: Package,
  pencil: Pencil,
  plus: Plus,
  refresh: RefreshCw,
  "rotate-cw": RotateCw,
  search: Search,
  share: Share2,
  "shield-check": ShieldCheck,
  shirt: Shirt,
  "shopping-bag": ShoppingBag,
  sliders: SlidersHorizontal,
  sparkles: Sparkles,
  star: Star,
  trash: Trash2,
  "volume-2": Volume2,
  "volume-x": VolumeX,
  watch: Watch,
  x: X,
};

export interface IconProps {
  name: IconName;
  size?: IconSize;
  strokeWidth?: number;
  className?: string;
  "aria-hidden"?: boolean;
}

export function Icon({
  name,
  size = "sm",
  strokeWidth = 1.5,
  className,
  "aria-hidden": ariaHidden = true,
}: IconProps) {
  const Component = ICON_MAP[name];
  return (
    <Component
      size={SIZE_MAP[size]}
      strokeWidth={strokeWidth}
      className={className ? `shrink-0 ${className}` : "shrink-0"}
      aria-hidden={ariaHidden}
    />
  );
}
