import { Reveal } from "../motion/reveal";

export type FaqAccordionItem = {
  id: string;
  question: string;
  answer: string;
};

type FaqAccordionProps = {
  items: FaqAccordionItem[];
};

export function FaqAccordion({ items }: FaqAccordionProps) {
  if (!items.length) return null;
  return (
    <div className="max-w-3xl mx-auto divide-y divide-white/10 border-y border-white/10">
      {items.map((item, i) => (
        <Reveal key={item.id} delay={i * 40} as="div">
          <details className="group py-5">
            <summary className="flex cursor-pointer items-center justify-between gap-6 list-none">
              <h3 className="text-base md:text-lg text-text font-medium">{item.question}</h3>
              <span
                aria-hidden="true"
                className="text-primary text-xl transition-transform duration-200 group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="mt-4 text-muted leading-relaxed">{item.answer}</p>
          </details>
        </Reveal>
      ))}
    </div>
  );
}
