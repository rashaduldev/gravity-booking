import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { t } from "@/lib/i18n/t";
import { formatDate } from "@/lib/i18n/format";
import { listBlogPosts } from "@/lib/marketing/blog";
import { PHOTOS } from "@/lib/marketing/photos";
import { Section } from "@/components/marketing/shell/section";
import { Container } from "@/components/marketing/shell/container";
import { HeroFullwidth } from "@/components/marketing/blocks/hero-fullwidth";
import { BlogCard } from "@/components/marketing/blocks/blog-card";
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
    title: t(dict, "blog.meta.title"),
    description: t(dict, "blog.meta.description"),
  };
}

export default async function BlogIndexPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  const posts = listBlogPosts(dict);
  const readMoreLabel = t(dict, "common.cta.readMore");

  return (
    <>
      <HeroFullwidth
        image={PHOTOS.riobambaBikePark}
        imageAlt={t(dict, "blog.hero.title")}
        eyebrow={t(dict, "blog.hero.eyebrow")}
        title={t(dict, "blog.hero.title")}
        subtitle={t(dict, "blog.hero.subtitle")}
        height="short"
      />

      <Section size="default">
        <Container size="wide">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <BlogCard
                key={post.slug}
                href={`/${lang}/blog/${post.slug}`}
                cover={post.cover}
                tag={post.tag}
                date={formatDate(post.date, lang)}
                title={post.title}
                excerpt={post.excerpt}
                readMoreLabel={readMoreLabel}
              />
            ))}
          </div>
        </Container>
      </Section>

      <Section tone="surface" size="default">
        <Container size="wide">
          <div className="max-w-2xl mx-auto text-center">
            <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">
              {t(dict, "blog.newsletter.title")}
            </p>
            <h2 className="font-display text-4xl md:text-5xl text-text">
              {t(dict, "blog.newsletter.title")}
            </h2>
            <p className="mt-4 text-muted">{t(dict, "blog.newsletter.body")}</p>
            <form className="mt-8 flex flex-col sm:flex-row gap-3 max-w-lg mx-auto">
              <input
                type="email"
                required
                placeholder={t(dict, "blog.newsletter.placeholder")}
                className="flex-1 h-12 rounded-full bg-white/5 border border-white/10 px-5 text-sm text-text placeholder:text-muted focus:outline-none focus:border-primary"
              />
              <button
                type="submit"
                className="h-12 px-7 rounded-full bg-primary text-white text-sm uppercase tracking-widest font-medium hover:bg-primary-hover transition-colors"
              >
                {t(dict, "blog.newsletter.submit")}
              </button>
            </form>
          </div>
        </Container>
      </Section>

      <CtaBand
        image={PHOTOS.chimborazoDescent}
        imageAlt=""
        title={t(dict, "blog.cta.title")}
        body={t(dict, "blog.cta.body")}
        primaryCta={{ label: t(dict, "blog.cta.primary"), href: `/${lang}/contacto` }}
        secondaryCta={{
          label: t(dict, "common.cta.whatsappShort"),
          href: t(dict, "common.contact.whatsappLink"),
        }}
      />
    </>
  );
}
