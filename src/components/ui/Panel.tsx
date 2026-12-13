import type { ReactNode } from "react";

/**
 * The dashboard's one card: same border, surface and padding everywhere, so
 * an overview reads as a set of equal blocks rather than loose sections.
 */
export default function Panel({
  children,
  className = "",
  as: Tag = "section",
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "aside";
}) {
  return (
    <Tag
      className={`rounded-sheet border border-border bg-surface p-5 sm:p-6 ${className}`}
    >
      {children}
    </Tag>
  );
}
