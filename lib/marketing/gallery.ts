import "server-only";
import type { Dictionary } from "@/lib/i18n/dictionary";
import type { ImageSrc } from "./photos";

export type GalleryCategory = "trails" | "landscapes" | "riders";

export type GalleryItem = {
  id: string;
  category: GalleryCategory;
  alt: string;
  src: ImageSrc;
};

/**
 * Gallery is driven by the 41 client photos in /public/photos/gallery
 * (g01..g41.webp). Categories are a best-effort classification so the filters
 * stay useful; alt text comes from a localized template (gallery.altDefault).
 */
const TOTAL = 41;

const CATEGORY: Record<number, GalleryCategory> = {
  1: "riders", 2: "trails", 3: "landscapes", 4: "trails", 5: "landscapes",
  6: "riders", 7: "trails", 8: "riders", 9: "trails", 10: "riders",
  11: "landscapes", 12: "trails", 13: "riders", 14: "riders", 15: "trails",
  16: "trails", 17: "trails", 18: "trails", 19: "riders", 20: "trails",
  21: "riders", 22: "riders", 23: "trails", 24: "riders", 25: "landscapes",
  26: "landscapes", 27: "riders", 28: "riders", 29: "landscapes", 30: "riders",
  31: "landscapes", 32: "landscapes", 33: "riders", 34: "riders", 35: "landscapes",
  36: "landscapes", 37: "riders", 38: "riders", 39: "landscapes", 40: "riders",
  41: "landscapes",
};

export function resolveGallery(dictionary: Dictionary): GalleryItem[] {
  const altBase =
    (dictionary.gallery?.altDefault as string | undefined) ??
    "Gravity Lines — Ecuadorian Andes MTB expedition";

  const items: GalleryItem[] = [];
  for (let i = 1; i <= TOTAL; i++) {
    const n = String(i).padStart(2, "0");
    items.push({
      id: `g${n}`,
      category: CATEGORY[i] ?? "riders",
      alt: `${altBase} ${i}`,
      src: `/photos/gallery/g${n}.webp`,
    });
  }
  return items;
}
