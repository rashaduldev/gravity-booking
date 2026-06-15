import type { StaticImageData } from "next/image";

// Hero banners (client-provided) — used by the homepage crossfade hero.
import heroBanner1 from "@/public/photos/hero/hero-1.webp";
import heroBanner2 from "@/public/photos/hero/hero-2.webp";

import quitoHeroBg from "@/public/photos/scenic/quito-hero.webp";
import cotopaxiBlackSand from "@/public/photos/scenic/cotopaxi-volcanic.webp";
import chimborazoDescent from "@/public/photos/scenic/chimborazo-descent.webp";
import banosCloudForest from "@/public/photos/scenic/banos-cloud-forest.webp";
import fullEcuadorEnduro from "@/public/photos/scenic/full-ecuador-enduro.webp";
import andesToAmazon from "@/public/photos/scenic/andes-to-amazon.webp";
import riobambaBikePark from "@/public/photos/scenic/riobamba-tech.webp";
import customPrivateTrip from "@/public/photos/scenic/custom-private.webp";
import aboutPreview from "@/public/photos/scenic/about-crew.webp";
import galleryExtra from "@/public/photos/scenic/gallery-extra.webp";

import teamAndres from "@/public/photos/team/rider-1.webp";
import teamMaria from "@/public/photos/team/rider-2.webp";
import teamDiego from "@/public/photos/team/rider-3.webp";
import teamCamila from "@/public/photos/team/rider-4.webp";

/**
 * Anything an `<Image src={...} />` accepts: a string URL or a statically
 * imported asset (which carries width/height + blurDataURL).
 */
export type ImageSrc = string | StaticImageData;

/**
 * Centralised marketing photo registry. Imports run at module load, so a
 * missing or renamed file becomes a build error instead of a runtime 404.
 * All assets are client-provided real terrain/rider photography (webp).
 */
export const PHOTOS = {
  heroBanner1,
  heroBanner2,
  quitoHeroBg,
  cotopaxiBlackSand,
  chimborazoDescent,
  banosCloudForest,
  fullEcuadorEnduro,
  andesToAmazon,
  riobambaBikePark,
  customPrivateTrip,
  aboutPreview,
  galleryExtra,
  teamAndres,
  teamMaria,
  teamDiego,
  teamCamila,
} as const;

export type PhotoKey = keyof typeof PHOTOS;
