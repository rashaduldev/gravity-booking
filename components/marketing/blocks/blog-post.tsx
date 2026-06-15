import type { BlogBodyBlock } from "@/lib/marketing/blog";
import Image from "next/image";

type BlogPostProps = {
  body: BlogBodyBlock[];
};

export function BlogPost({ body }: BlogPostProps) {
  return (
    <article className="prose-invert max-w-3xl mx-auto space-y-6">
      {body.map((block, i) => {
        if (block.type === "h2") {
          return (
            <h2 key={i} className="font-display text-3xl text-text mt-12">
              {block.text}
            </h2>
          );
        }
        if (block.type === "img") {
          return (
            <figure key={i} className="relative aspect-[16/9] my-10 rounded-2xl overflow-hidden border border-white/10">
              <Image src={block.src} alt={block.alt} fill className="object-cover" sizes="(min-width: 1024px) 768px, 100vw" />
            </figure>
          );
        }
        return (
          <p key={i} className="text-muted text-lg leading-relaxed">
            {block.text}
          </p>
        );
      })}
    </article>
  );
}
