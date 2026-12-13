"use client";

import { Check, Circle } from "lucide-react";

import Button from "@/components/ui/Button";
import SectionHeader from "@/components/ui/SectionHeader";

export type ChecklistItem = { done: boolean; label: string; href?: string };

/** What a paid draft still needs before it can be published (§7.1). */
export default function PublishChecklist({
  checklist,
  isPublishing,
  readOnly,
  publish,
}: {
  checklist: ChecklistItem[];
  isPublishing: boolean;
  readOnly: boolean;
  publish: () => Promise<void>;
}) {
  return (
    <section className="rounded-sheet border border-border bg-surface p-5 sm:p-6">
      <SectionHeader
        align="start"
        eyebrow="Draft"
        title="Ready to sell?"
        description="Guests can buy tickets once the event is published."
      />
      <ul className="mt-4 space-y-2 text-sm">
        {checklist.map((item) => (
          <li key={item.label} className="flex items-center gap-2.5">
            {item.done ? (
              <Check
                aria-hidden
                className="size-4 text-status-going"
                strokeWidth={2.5}
              />
            ) : (
              <Circle aria-hidden className="size-4 text-muted-foreground" />
            )}
            <span className={item.done ? "" : "text-muted-foreground"}>
              {item.label}
            </span>
            {!item.done && item.href && (
              <a
                href={item.href}
                className="text-xs font-semibold underline underline-offset-4"
              >
                Set up
              </a>
            )}
          </li>
        ))}
      </ul>
      <Button
        className="mt-5"
        disabled={isPublishing || readOnly || checklist.some((c) => !c.done)}
        onClick={() => void publish()}
      >
        {isPublishing ? "Publishing…" : "Publish event"}
      </Button>
    </section>
  );
}
