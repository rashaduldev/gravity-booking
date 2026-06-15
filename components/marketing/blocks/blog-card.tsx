import Link from "next/link";
import type { Route } from "next";
import Image from "next/image";
import type { ImageSrc } from "@/lib/marketing/photos";

type BlogCardProps = {
  href: string;
  cover: ImageSrc;
  tag: string;
  date: string;
  title: string;
  excerpt: string;
  readMoreLabel: string;
};

export function BlogCard({
  href,
  cover,
  tag,
  date,
  title,
  excerpt,
  readMoreLabel,
}: BlogCardProps) {
  return (
    <Link
      href={href as Route}
      className="gl-lift gl-ring gl-arrow-host group overflow-hidden rounded-2xl border border-white/8 bg-card flex flex-col"
    >
      <div className="relative aspect-16/10 overflow-hidden">
        <Image
          src={cover}
          alt=""
          fill
          sizes="(min-width: 1024px) 33vw, 100vw"
          className="object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <span className="absolute top-4 left-4 text-[10px] uppercase tracking-widest bg-primary/90 text-white px-3 py-1 rounded-full">
          {tag}
        </span>
      </div>
      <div className="p-6 flex-1 flex flex-col">
        <p className="text-xs text-muted">{date}</p>
        <h3 className="mt-2 font-display text-xl text-text leading-snug">{title}</h3>
        <p className="mt-3 text-sm text-muted leading-relaxed line-clamp-3">{excerpt}</p>
        <span className="mt-auto pt-5 text-xs uppercase tracking-widest text-primary">
          {readMoreLabel} <span className="gl-arrow inline-block">→</span>
        </span>
      </div>
    </Link>
  );
}
