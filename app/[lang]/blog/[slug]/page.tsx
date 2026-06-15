import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import type { Route } from "next";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionary";
import { t } from "@/lib/i18n/t";
import { formatDate } from "@/lib/i18n/format";
import { findBlogPost, listBlogPosts } from "@/lib/marketing/blog";
import { PHOTOS } from "@/lib/marketing/photos";
import { Section } from "@/components/marketing/shell/section";
import { Container } from "@/components/marketing/shell/container";
import { BlogPost } from "@/components/marketing/blocks/blog-post";
import { BlogCard } from "@/components/marketing/blocks/blog-card";
import { CtaBand } from "@/components/marketing/blocks/cta-band";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const dict = await getDictionary(lang);
  const post = findBlogPost(dict, slug);
  if (!post) return {};
  return {
    title: `${post.title} · Gravity Lines`,
    description: post.excerpt,
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const dict = await getDictionary(lang);

  const post = findBlogPost(dict, slug);
  if (!post) notFound();

  const related = listBlogPosts(dict)
    .filter((p) => p.slug !== post.slug)
    .slice(0, 3);
  const readMoreLabel = t(dict, "common.cta.readMore");

  return (
    <>
      <section className="relative w-full overflow-hidden">
        <div className="relative aspect-[16/9] md:aspect-[21/9] w-full">
          <Image
            src={post.cover}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-t from-bg via-bg/40 to-bg/10" />
        </div>
      </section>

      <Section size="default">
        <Container size="wide">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-xs uppercase tracking-[0.3em] text-primary">{post.tag}</p>
            <h1 className="mt-4 font-display text-4xl md:text-6xl text-text leading-tight">
              {post.title}
            </h1>
            <p className="mt-5 text-sm text-muted">{formatDate(post.date, lang)}</p>
            <p className="mt-6 text-lg text-text/80 leading-relaxed">{post.excerpt}</p>
          </div>

          <div className="mt-16">
            <BlogPost body={post.body} />
          </div>

          <div className="max-w-3xl mx-auto mt-16 pt-10 border-t border-white/8">
            <Link
              href={`/${lang}/blog` as Route}
              className="inline-flex items-center gap-2 text-sm uppercase tracking-widest text-muted hover:text-primary transition-colors"
            >
              ← {t(dict, "common.nav.blog")}
            </Link>
          </div>
        </Container>
      </Section>

      {related.length > 0 && (
        <Section tone="surface" size="default">
          <Container size="wide">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="font-display text-3xl md:text-4xl text-text">
                {t(dict, "common.cta.readMore")}
              </h2>
            </div>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <BlogCard
                  key={p.slug}
                  href={`/${lang}/blog/${p.slug}`}
                  cover={p.cover}
                  tag={p.tag}
                  date={formatDate(p.date, lang)}
                  title={p.title}
                  excerpt={p.excerpt}
                  readMoreLabel={readMoreLabel}
                />
              ))}
            </div>
          </Container>
        </Section>
      )}

      <CtaBand
        image={PHOTOS.andesToAmazon}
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
