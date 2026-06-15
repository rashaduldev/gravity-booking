import { Reveal } from "../motion/reveal";

type ValuePropRowProps = {
  items: { title: string; body: string }[];
  eyebrow?: string;
  title?: string;
  subtitle?: string;
};

export function ValuePropRow({ items, eyebrow, title, subtitle }: ValuePropRowProps) {
  return (
    <div>
      {(eyebrow || title || subtitle) && (
        <div className="text-center mb-16 max-w-2xl mx-auto">
          {eyebrow && (
            <p className="text-xs uppercase tracking-[0.3em] text-primary mb-4">{eyebrow}</p>
          )}
          {title && <h2 className="font-display text-4xl md:text-5xl text-text">{title}</h2>}
          {subtitle && <p className="mt-4 text-muted text-lg">{subtitle}</p>}
        </div>
      )}
      <div className="grid gap-8 md:grid-cols-3">
        {items.map((item, i) => (
          <Reveal key={item.title} delay={i * 80}>
            <div className="rounded-2xl border border-white/8 bg-card p-8 h-full gl-lift">
              <span className="font-display text-5xl text-primary/40 leading-none">0{i + 1}</span>
              <h3 className="font-display text-2xl mt-4 text-text">{item.title}</h3>
              <p className="mt-3 text-muted leading-relaxed">{item.body}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
