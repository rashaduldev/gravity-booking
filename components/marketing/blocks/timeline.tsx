import { Reveal } from "../motion/reveal";

type TimelineProps = {
  items: { year: string; title: string; body: string }[];
};

export function Timeline({ items }: TimelineProps) {
  return (
    <ol className="relative border-l border-white/10 pl-8 md:pl-12 space-y-12 max-w-3xl mx-auto">
      {items.map((item, i) => (
        <Reveal as="li" key={item.year} delay={i * 80} className="relative group">
          <span
            aria-hidden="true"
            className="absolute -left-[2.15rem] md:-left-[3.15rem] top-1.5 w-3 h-3 rounded-full bg-primary ring-4 ring-bg transition-transform duration-300 group-hover:scale-150"
          />
          <p className="font-display text-3xl md:text-4xl text-primary">{item.year}</p>
          <h3 className="font-display text-xl mt-1 text-text">{item.title}</h3>
          <p className="mt-2 text-muted leading-relaxed">{item.body}</p>
        </Reveal>
      ))}
    </ol>
  );
}
