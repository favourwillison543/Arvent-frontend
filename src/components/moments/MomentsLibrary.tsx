"use client";

import { Plus, RefreshCw } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { HOME_WRAP } from "@/components/event-dashboard/gutters";
import Button from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import PageHeader from "@/components/ui/PageHeader";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { useMomentStatus } from "@/hooks/useMomentManage";
import { useMoments } from "@/hooks/useMoments";
import type { MomentLifecycleAction } from "@/lib/api/moments";
import { describeError } from "@/lib/http/errorMessage";
import type { Moment, MomentKind } from "@/lib/types/moment";

import { kinds } from "./data";
import MomentRow from "./MomentRow";

const kindIds = Object.keys(kinds) as MomentKind[];
const DONE: Record<MomentLifecycleAction, string> = {
  publish: "Published. Anyone with the link can open it.",
  archive: "Archived. Restore it whenever you like.",
  restore: "Restored.",
};

/** The same filter chip as the public Moments wall. */
function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-semibold transition ${
        on ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:border-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

const tab = (on: boolean) =>
  `rounded-field px-4 py-2 text-sm font-semibold transition ${on ? "bg-surface text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`;

/**
 * `/moments/mine`: every Moment I've made, apart from my events. Moments have
 * no quota, and archiving or deleting an event never touches them.
 */
export default function MomentsLibrary() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const view = params.get("view") === "archived" ? "archived" : "active";
  const [kind, setKind] = useState<MomentKind | undefined>();
  const { moments, loading, error, refetch } = useMoments({ view, kind, limit: 50 });
  const { change, pending } = useMomentStatus();
  const [archiving, setArchiving] = useState<Moment | null>(null);

  const run = async (moment: Moment, action: MomentLifecycleAction) => {
    try {
      await change({ id: moment.id, action });
      toast.success(DONE[action]);
      setArchiving(null);
    } catch (cause) {
      toast.error(describeError(cause, "That didn’t work. Please try again."));
    }
  };

  const setView = (next: "active" | "archived") =>
    router.replace(next === "archived" ? `${pathname}?view=archived` : pathname, { scroll: false });

  return (
    <div className="workspace-dashboard min-h-dvh bg-dashboard">
      <PageHeader
        width="wide"
        title="Your Moments"
        description="Announcements, save the dates, milestones and thank-yous. They’re unlimited and don’t use your event allowance."
        actions={
          <Button href="/moments/new" size="sm">
            <Plus className="size-4" aria-hidden /> New Moment
          </Button>
        }
      />

      <div className={`${HOME_WRAP} space-y-5 pb-10`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="tablist" aria-label="Which Moments" className="inline-flex w-fit rounded-field bg-muted p-1">
            <button role="tab" type="button" aria-selected={view === "active"} className={tab(view === "active")} onClick={() => setView("active")}>
              Active
            </button>
            <button role="tab" type="button" aria-selected={view === "archived"} className={tab(view === "archived")} onClick={() => setView("archived")}>
              Archived
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Type of Moment">
            <Chip on={!kind} onClick={() => setKind(undefined)}>All</Chip>
            {kindIds.map((k) => (
              <Chip key={k} on={kind === k} onClick={() => setKind(k)}>
                {kinds[k].label}
              </Chip>
            ))}
          </div>
        </div>

        {loading ? (
          <SkeletonRows count={4} />
        ) : error ? (
          <div className="rounded-panel bg-muted px-6 py-12 text-center">
            <p className="font-display text-base font-bold">We couldn’t load your Moments</p>
            <p className="mt-1 text-sm text-muted-foreground">{describeError(error, "Check your connection and try again.")}</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={() => void refetch()}>
              <RefreshCw className="size-4" aria-hidden /> Try again
            </Button>
          </div>
        ) : moments.length === 0 ? (
          <div className="rounded-panel bg-muted px-6 py-14 text-center">
            <p className="font-display text-base font-bold">
              {view === "archived" ? "Nothing archived" : kind ? `No ${kinds[kind].label} Moments yet` : "No Moments yet"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {view === "archived"
                ? "Moments you archive are kept here and can be restored."
                : "Share news, a date to save, a milestone or a thank-you, with or without an event."}
            </p>
            {view === "active" && (
              <Button href="/moments/new" size="sm" className="mt-4">
                Make a Moment
              </Button>
            )}
          </div>
        ) : (
          <ul className="space-y-3">
            {moments.map((m) => (
              <MomentRow
                key={m.id}
                moment={m}
                busy={pending?.id === m.id}
                onAction={(action) => (action === "archive" ? setArchiving(m) : void run(m, action))}
              />
            ))}
          </ul>
        )}
      </div>

      {archiving && (
        <ConfirmDialog
          tone="default"
          title="Archive this Moment?"
          description={`“${archiving.title}” will stop opening for anyone with the link. It’s kept, and you can restore it any time. Any linked event isn’t affected.`}
          confirmLabel="Archive"
          busy={pending?.id === archiving.id}
          onConfirm={() => void run(archiving, "archive")}
          onClose={() => setArchiving(null)}
        />
      )}
    </div>
  );
}
