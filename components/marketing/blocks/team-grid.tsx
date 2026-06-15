import Image from "next/image";
import { Reveal } from "../motion/reveal";
import type { ImageSrc } from "@/lib/marketing/photos";

export type TeamGridMember = {
  id: string;
  name: string;
  role: string;
  bio: string | null;
  photoUrl: ImageSrc | null;
  initials: string;
};

type TeamGridProps = {
  members: TeamGridMember[];
};

export function TeamGrid({ members }: TeamGridProps) {
  if (!members.length) return null;
  return (
    <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
      {members.map((m, i) => (
        <Reveal key={m.id} delay={i * 60}>
          <article className="group text-center">
            <div className="gl-image-zoom gl-ring relative mx-auto aspect-square w-40 rounded-full overflow-hidden border border-white/10 bg-card flex items-center justify-center">
              {m.photoUrl ? (
                <Image
                  src={m.photoUrl}
                  alt={m.name}
                  fill
                  sizes="160px"
                  className="object-cover"
                />
              ) : (
                <span className="font-display text-4xl text-text/60">{m.initials}</span>
              )}
            </div>
            <h3 className="mt-5 font-display text-xl text-text">{m.name}</h3>
            <p className="text-primary text-xs uppercase tracking-widest mt-1">{m.role}</p>
            {m.bio && <p className="mt-3 text-sm text-muted leading-relaxed">{m.bio}</p>}
          </article>
        </Reveal>
      ))}
    </div>
  );
}
