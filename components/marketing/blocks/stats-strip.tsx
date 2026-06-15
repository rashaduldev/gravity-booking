import { CountUp } from "../motion/count-up";
import { Reveal } from "../motion/reveal";

type StatsStripProps = {
  title?: string;
  items: { value: number; label: string }[];
};

export function StatsStrip({ title, items }: StatsStripProps) {
  return (
    <div>
      {title && (
        <h2 className="font-display text-3xl md:text-4xl text-center text-text mb-12">{title}</h2>
      )}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
        {items.map((stat, i) => (
          <Reveal key={stat.label} delay={i * 60} className="text-center">
            <p className="font-display text-5xl md:text-6xl text-primary leading-none">
              <CountUp value={stat.value} />
              {stat.value >= 100 ? "+" : ""}
            </p>
            <p className="mt-3 text-xs uppercase tracking-widest text-muted">{stat.label}</p>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
