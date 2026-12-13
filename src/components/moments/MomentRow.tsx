"use client";

import { Archive, ArchiveRestore, Eye, Link2, Pencil, Send } from "lucide-react";
import { toast } from "sonner";

import Button from "@/components/ui/Button";
import type { MomentLifecycleAction } from "@/lib/api/moments";
import type { Moment } from "@/lib/types/moment";

import { kinds } from "./data";
import { MiniMoment } from "./MomentArt";

const STATUS: Record<NonNullable<Moment["status"]>, { label: string; className: string }> = {
  draft: { label: "Draft", className: "bg-muted text-muted-foreground" },
  published: { label: "Published", className: "bg-foreground text-background" },
  archived: { label: "Archived", className: "border border-border text-muted-foreground" },
};

const made = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

async function copyLink(id: string) {
  try {
    await navigator.clipboard.writeText(`${window.location.origin}/m/${id}`);
    toast.success("Link copied.");
  } catch {
    toast.error("We couldn’t copy the link. Open the Moment and copy it from the address bar.");
  }
}

/** One Moment in the library: what it is, its state, what it links to, and what you can do next. */
export default function MomentRow({
  moment,
  busy,
  onAction,
}: {
  moment: Moment;
  busy: boolean;
  onAction: (action: MomentLifecycleAction) => void;
}) {
  const status = moment.status ?? "published";
  const meta = kinds[moment.kind];

  return (
    <li className="flex flex-col gap-4 rounded-sheet border border-border bg-surface p-4 sm:flex-row sm:items-center sm:p-5">
      <div className="w-14 shrink-0" aria-hidden>
        <MiniMoment kind={moment.kind} className="rounded-field" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-2xs font-semibold uppercase tracking-label text-muted-foreground">{meta.label}</span>
          <span className={`rounded-full px-2 py-0.5 text-2xs font-semibold ${STATUS[status].className}`}>
            {STATUS[status].label}
          </span>
        </div>
        <p className="mt-1 truncate font-display text-base font-bold">{moment.title || "Untitled"}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          Made {made(moment.createdAt)} · {moment.event ? `Linked to ${moment.event.name}` : "Independent"}
        </p>
      </div>

      <div className="flex flex-wrap gap-2 sm:justify-end">
        {status === "archived" ? (
          <Button size="sm" variant="outline" disabled={busy} onClick={() => onAction("restore")}>
            <ArchiveRestore className="size-4" aria-hidden /> Restore
          </Button>
        ) : (
          <>
            <Button size="sm" variant="outline" href={`/moments/${moment.id}/edit`}>
              <Pencil className="size-4" aria-hidden /> Edit
            </Button>
            {status === "published" ? (
              <>
                <Button size="sm" variant="outline" href={`/m/${moment.id}`}>
                  <Eye className="size-4" aria-hidden /> View
                </Button>
                <Button size="sm" variant="outline" onClick={() => void copyLink(moment.id)}>
                  <Link2 className="size-4" aria-hidden /> Copy link
                </Button>
              </>
            ) : (
              <Button size="sm" disabled={busy} onClick={() => onAction("publish")}>
                <Send className="size-4" aria-hidden /> Publish
              </Button>
            )}
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => onAction("archive")} aria-label={`Archive ${moment.title}`}>
              <Archive className="size-4" aria-hidden /> Archive
            </Button>
          </>
        )}
      </div>
    </li>
  );
}
