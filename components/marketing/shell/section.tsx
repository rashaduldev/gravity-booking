import * as React from "react";
import { cn } from "@/lib/utils";

type SectionProps = {
  children: React.ReactNode;
  className?: string;
  id?: string;
  tone?: "default" | "surface" | "dark";
  size?: "default" | "sm" | "lg" | "none";
};

const tones = {
  default: "bg-bg text-text",
  surface: "bg-surface text-text",
  dark: "bg-[#070708] text-text",
} as const;

const sizes = {
  none: "",
  sm: "py-12 md:py-16",
  default: "py-20 md:py-28",
  lg: "py-28 md:py-40",
} as const;

export function Section({
  children,
  className,
  id,
  tone = "default",
  size = "default",
}: SectionProps) {
  return (
    <section id={id} className={cn(tones[tone], sizes[size], className)}>
      {children}
    </section>
  );
}
