import type { ReactNode } from "react";

/**
 * Minimal embed wrapper. Root `<html>/<body>` come from app/layout.tsx; this
 * just provides a neutral, full-bleed container suitable for iframe rendering
 * with no admin chrome.
 */
export default function EmbedLayout({ children }: { children: ReactNode }) {
  return <div className="min-h-full bg-white text-neutral-900">{children}</div>;
}
