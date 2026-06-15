import * as React from "react";
import { cn } from "@/lib/utils";

type BookingCtaProps = {
  href: string;
  children?: React.ReactNode;
  variant?: "primary" | "outline" | "ghost";
  size?: "md" | "lg";
  className?: string;
  openInNewTab?: boolean;
};

const base =
  "gl-shine inline-flex items-center justify-center gap-2 rounded-full font-medium tracking-wide transition-all duration-300 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg";

const variants = {
  primary:
    "bg-primary text-white hover:bg-primary-hover shadow-[0_8px_24px_-6px_rgba(229,101,27,0.45)] hover:shadow-[0_18px_40px_-10px_rgba(255,122,43,0.6)]",
  outline:
    "border border-white/20 bg-white/5 text-text backdrop-blur-sm hover:border-primary hover:bg-white/10 hover:shadow-[0_10px_30px_-12px_rgba(229,101,27,0.45)]",
  ghost: "text-text hover:bg-white/5",
} as const;

const sizes = {
  md: "h-11 px-6 text-sm",
  lg: "h-14 px-8 text-base",
} as const;

export function BookingCta({
  href,
  children = "Book now",
  variant = "primary",
  size = "md",
  className,
  openInNewTab = false,
}: BookingCtaProps) {
  const target = openInNewTab
    ? { target: "_blank", rel: "noopener noreferrer" as const }
    : {};
  return (
    <a
      href={href}
      className={cn(base, variants[variant], sizes[size], className)}
      {...target}
    >
      {children}
    </a>
  );
}
