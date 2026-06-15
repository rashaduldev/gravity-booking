import { Reveal } from "../motion/reveal";

type ValuesGridProps = {
  items: { title: string; body: string }[];
};

export function ValuesGrid({ items }: ValuesGridProps) {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      {items.map((item, i) => (
        <Reveal key={item.title} delay={i * 60}>
          <div className="gl-lift gl-ring rounded-2xl border border-white/8 bg-card p-8 h-full">
            <h3 className="font-display text-2xl text-text">{item.title}</h3>
            <p className="mt-3 text-muted leading-relaxed">{item.body}</p>
          </div>
        </Reveal>
      ))}
    </div>
  );
}
