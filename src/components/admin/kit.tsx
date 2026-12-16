"use client";

import { useState, type ReactNode } from "react";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import Button from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import Input from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import Textarea from "@/components/ui/Textarea";
import { type ListQuery, type Page } from "@/lib/api/admin";
import { describeError } from "@/lib/http/errorMessage";
import { ApiError } from "@/lib/http/errors";

const TABS = [
  "overview",
  "revenue",
  "payouts",
  "organizers",
  "orders",
  "payments",
  "refunds",
  "disputes",
  "webhooks",
  "usage",
  "audit",
  "waitlist",
  "admins",
] as const;

export type Tab = (typeof TABS)[number];

/** Each section has its own address, so refresh, back and bookmarks work. */
export const tabHref = (tab: Tab) => `?section=${tab}`;
export const toTab = (value: string | null): Tab =>
  TABS.find((t) => t === value) ?? "overview";

export const when = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString("en-NG", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "–";
export const label = (value: string) => value.replace(/_/g, " ");

export function useList<T, Q extends { cursor?: string } = ListQuery>(
  key: string,
  fetch: (q: Q) => Promise<Page<T>>,
  query: Q,
) {
  return useInfiniteQuery({
    queryKey: ["admin", key, query],
    queryFn: ({ pageParam }) => fetch({ ...query, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

const BAD = new Set([
  "failed",
  "unmatched",
  "manual_review",
  "needs_review",
  "needs_attention",
  "duplicate",
  "lost",
  "suspended",
]);

/** A status in a table: plain when all is well, red when somebody has to look. */
export function Status({ value }: { value: string }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold first-letter:uppercase ${
        BAD.has(value) ? "border-destructive/40 text-destructive" : "border-border text-muted-foreground"
      }`}
    >
      {label(value)}
    </span>
  );
}

export function Filters({
  statuses,
  query,
  setQuery,
  search,
}: {
  statuses: string[];
  query: ListQuery;
  setQuery: (q: ListQuery) => void;
  search?: string;
}) {
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {search && (
        <Input
          aria-label={search}
          placeholder={search}
          wrapperClassName="w-full sm:w-72"
          value={query.q ?? ""}
          onChange={(e) => setQuery({ ...query, q: e.target.value })}
        />
      )}
      <Chip
        selected={!query.status}
        onClick={() => setQuery({ ...query, status: undefined })}
      >
        All
      </Chip>
      {statuses.map((s) => (
        <Chip
          key={s}
          selected={query.status === s}
          onClick={() => setQuery({ ...query, status: s })}
          className="capitalize"
        >
          {label(s)}
        </Chip>
      ))}
    </div>
  );
}

/** Every containment or money action goes through here: a reason, then the call. */
export function ReasonDialog({
  title,
  description,
  confirm,
  optional = false,
  destructive = false,
  extra,
  onSubmit,
  onClose,
}: {
  title: string;
  description?: string;
  confirm: string;
  optional?: boolean;
  destructive?: boolean;
  extra?: ReactNode;
  onSubmit: (reason: string) => Promise<unknown>;
  onClose: () => void;
}) {
  const refresh = useRefresh();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ready = optional || reason.trim().length >= 3;

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await onSubmit(reason.trim());
      onClose();
    } catch (cause) {
      // Another admin may have got there first: show the lists as they are now.
      if (cause instanceof ApiError && cause.status === 409) refresh();
      setError(describeError(cause, "That didn’t work."));
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose}>
      {description && (
        <p className="mb-4 text-sm text-muted-foreground">{description}</p>
      )}
      <div className="space-y-4">
        {extra}
        <Textarea
          label={
            optional ? "Note (optional)" : "Reason (kept in the audit log)"
          }
          rows={3}
          maxLength={1000}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant={destructive ? "destructive" : "primary"}
          disabled={busy || !ready}
          onClick={() => void submit()}
        >
          {busy ? "Working…" : confirm}
        </Button>
      </div>
    </Modal>
  );
}

export function useRefresh() {
  const queryClient = useQueryClient();
  return () => void queryClient.invalidateQueries({ queryKey: ["admin"] });
}

