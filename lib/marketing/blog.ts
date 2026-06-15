import "server-only";
import type { Dictionary } from "@/lib/i18n/dictionary";
import { PHOTOS, type ImageSrc } from "./photos";

export type BlogBodyBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "img"; src: ImageSrc; alt: string };

export type BlogPost = {
  slug: string;
  tag: string;
  date: string;
  title: string;
  excerpt: string;
  body: BlogBodyBlock[];
  cover: ImageSrc;
};

const COVERS: Record<string, ImageSrc> = {
  "top-5-enduro-trails-quito": PHOTOS.cotopaxiBlackSand,
  "what-to-pack-multi-day-mtb-ecuador": PHOTOS.riobambaBikePark,
  "chimborazo-descent-firsthand": PHOTOS.chimborazoDescent,
  "prepare-for-high-altitude-mtb": PHOTOS.fullEcuadorEnduro,
};

const FALLBACK_COVER: ImageSrc = PHOTOS.quitoHeroBg;

type RawPost = {
  slug: string;
  tag: string;
  date: string;
  title: string;
  excerpt: string;
  body: BlogBodyBlock[];
};

export function listBlogPosts(dictionary: Dictionary): BlogPost[] {
  const raw = (dictionary.blog?.posts as RawPost[] | undefined) ?? [];
  return raw.map((post) => ({
    ...post,
    cover: COVERS[post.slug] ?? FALLBACK_COVER,
  }));
}

export function findBlogPost(dictionary: Dictionary, slug: string): BlogPost | null {
  return listBlogPosts(dictionary).find((p) => p.slug === slug) ?? null;
}
