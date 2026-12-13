"use client";

import Link from "next/link";

import Button from "@/components/ui/Button";
import PageHeader from "@/components/ui/PageHeader";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { HOME_WRAP } from "@/components/event-dashboard/gutters";
import { timeAgo } from "@/components/event-dashboard/ui";
import { useInbox } from "@/hooks/useInbox";
import type { InboxItem } from "@/lib/api/inbox";
import { describeError } from "@/lib/http/errorMessage";

/** Where a notification leads: the guest list for guest news, the event otherwise. */
function hrefFor(item: InboxItem) {
  if (!item.eventId) return null;
  if (item.kind === "event_archived") return "/archived";
  if (item.kind === "plan_limit_reached" || item.kind === "payment_dispute") return `/events/${item.eventId}`;

  return `/events/${item.eventId}/guests`;
}

/**
 * The organiser's notifications: RSVPs, changed RSVPs, reconfirmation answers,
 * archived events and free-plan limits. In-app only for this release.
 */
export default function NotificationsPage() {
  const inbox = useInbox();
  const unread = inbox.items.some((item) => !item.read);

  return (
    <div className="workspace-dashboard min-h-dvh overflow-hidden bg-dashboard">
      <PageHeader
        width="wide"
        className="relative z-10"
        title="Notifications"
        description="RSVPs, reconfirmations and updates about your events."
        actions={
          unread ? (
            <Button variant="outline" size="sm" disabled={inbox.isMarkingAll} onClick={() => void inbox.markAllRead()}>
              Mark all as read
            </Button>
          ) : undefined
        }
      />

      <div className={`${HOME_WRAP} relative z-10 max-w-3xl pb-8`}>
        {inbox.isLoading ? (
          <SkeletonRows count={5} />
        ) : inbox.error ? (
          <p role="alert" className="text-sm text-destructive">
            {describeError(inbox.error, "We couldn’t load your notifications.")}
          </p>
        ) : inbox.items.length ? (
          <>
            <ul className="divide-y divide-border rounded-panel border border-border bg-surface">
              {inbox.items.map((item) => (
                <Row key={item.id} item={item} onRead={inbox.markRead} />
              ))}
            </ul>
            {inbox.hasMore && (
              <Button variant="outline" size="sm" className="mt-4" disabled={inbox.isLoadingMore} onClick={inbox.loadMore}>
                Show older
              </Button>
            )}
          </>
        ) : (
          <div className="rounded-panel bg-muted px-6 py-14 text-center">
            <p className="font-display text-base font-bold">You’re all caught up</p>
            <p className="mt-1 text-sm text-muted-foreground">
              New RSVPs and reconfirmations will show up here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ item, onRead }: { item: InboxItem; onRead: (id: string, read?: boolean) => Promise<unknown> }) {
  const href = hrefFor(item);
  const body = (
    <>
      <span className="flex items-start gap-3">
        <span
          aria-hidden
          className={`mt-1.5 size-2 shrink-0 rounded-full ${item.read ? "bg-transparent" : "bg-foreground"}`}
        />
        <span className="min-w-0 flex-1">
          <span className={`block text-sm ${item.read ? "font-medium text-muted-foreground" : "font-semibold"}`}>
            {item.title}
          </span>
          <span className="mt-0.5 block text-xs text-muted-foreground">{item.body}</span>
          <span className="mt-1 block text-2xs text-muted-foreground">{timeAgo(item.createdAt)}</span>
        </span>
      </span>
    </>
  );

  return (
    <li className="flex items-start gap-2 px-4 py-3">
      {href ? (
        <Link href={href} className="min-w-0 flex-1" onClick={() => void (!item.read && onRead(item.id))}>
          {body}
        </Link>
      ) : (
        <div className="min-w-0 flex-1">{body}</div>
      )}
      <button
        type="button"
        onClick={() => void onRead(item.id, !item.read)}
        className="shrink-0 rounded-field px-2 py-1 text-2xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        {item.read ? "Mark unread" : "Mark read"}
      </button>
    </li>
  );
}
