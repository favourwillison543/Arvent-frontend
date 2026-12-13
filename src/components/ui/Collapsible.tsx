import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

import { CARD_TITLE } from "./type";

/** A card that opens from its heading, for parts of a page that aren't needed on every visit. */
export function Collapsible({
  title,
  description,
  defaultOpen = false,
  children,
}: {
  title: string;
  description?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  return (
    <details
      open={defaultOpen}
      className="group rounded-panel border border-border bg-surface"
    >
      <summary className="flex cursor-pointer list-none items-center gap-4 rounded-panel px-4 py-3.5 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0 flex-1">
          <h2 className={CARD_TITLE}>{title}</h2>
          {description && (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        <ChevronDown
          aria-hidden="true"
          size={20}
          className="shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="border-t border-border p-4">{children}</div>
    </details>
  );
}
