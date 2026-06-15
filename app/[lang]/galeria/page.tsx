import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { t } from "@/lib/i18n/t";
import { resolveGallery } from "@/lib/marketing/gallery";
import { PHOTOS } from "@/lib/marketing/photos";
import { Section } from "@/components/marketing/shell/section";
import { Container } from "@/components/marketing/shell/container";
import { HeroFullwidth } from "@/components/marketing/blocks/hero-fullwidth";
import {
  GalleryGrid,
  type GalleryGridItem,
} from "@/components/marketing/blocks/gallery-grid";
import { CtaBand } from "@/components/marketing/blocks/cta-band";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    title: t(dict, "gallery.meta.title"),
    description: t(dict, "gallery.meta.description"),
  };
}

export default async function GalleryPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  const items: GalleryGridItem[] = resolveGallery(dict).map((g) => ({
    id: g.id,
    src: g.src,
    alt: g.alt,
    category: g.category,
  }));

  const filters = [
    { key: "all", label: t(dict, "gallery.filters.all") },
    { key: "trails", label: t(dict, "gallery.filters.trails") },
    { key: "landscapes", label: t(dict, "gallery.filters.landscapes") },
    { key: "riders", label: t(dict, "gallery.filters.riders") },
  ];

  return (
    <>
      <HeroFullwidth
        image={PHOTOS.banosCloudForest}
        imageAlt={t(dict, "gallery.hero.title")}
        eyebrow={t(dict, "gallery.hero.eyebrow")}
        title={t(dict, "gallery.hero.title")}
        subtitle={t(dict, "gallery.hero.subtitle")}
        height="short"
      />

      <Section size="default">
        <Container size="wide">
          <GalleryGrid items={items} filters={filters} />
        </Container>
      </Section>

      <CtaBand
        image={PHOTOS.fullEcuadorEnduro}
        imageAlt=""
        title={t(dict, "gallery.cta.title")}
        body={t(dict, "gallery.cta.body")}
        primaryCta={{ label: t(dict, "gallery.cta.primary"), href: `/${lang}/servicios` }}
        secondaryCta={{
          label: t(dict, "common.cta.whatsappShort"),
          href: t(dict, "common.contact.whatsappLink"),
        }}
      />
    </>
  );
}
