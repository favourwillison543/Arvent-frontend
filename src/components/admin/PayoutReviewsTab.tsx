"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import { DataTable, Sub, usePages } from "@/components/ui/DataTable";
import Input from "@/components/ui/Input";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { admin } from "@/lib/api/admin";
import { describeError } from "@/lib/http/errorMessage";
import { when, ReasonDialog, useRefresh } from "./kit";
import { loadError } from "@/lib/http/queryState";

export function PayoutReviews() {
  const refresh = useRefresh();
  const query = useQuery({
    queryKey: ["admin", "payout-reviews"],
    queryFn: admin.payoutReviews,
  });
  const [acting, setActing] = useState<{
    id: string;
    approve: boolean;
    name: string;
  } | null>(null);

  const [search, setSearch] = useState("");
  const items = query.data?.items ?? [];
  const term = search.trim().toLowerCase();
  const found = items.filter((r) =>
    [r.organizer.name, r.organizer.email, r.bankName, r.accountName].some((v) => v.toLowerCase().includes(term)),
  );
  const { rows, pager } = usePages("Payout reviews", found, 25);

  if (query.isLoading) return <SkeletonRows count={3} />;
  if (loadError(query))
    return (
      <p role="alert" className="text-sm text-destructive">
        {describeError(query.error, "We couldn’t load the payout reviews.")}
      </p>
    );
  if (items.length === 0)
    return (
      <p className="text-sm text-muted-foreground">
        No payout changes are waiting for review.
      </p>
    );

  return (
    <>
      <Input
        aria-label="Search name, email or bank"
        placeholder="Search name, email or bank"
        wrapperClassName="mb-4 w-full sm:w-72"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {found.length === 0 ? (
        <p className="text-sm text-muted-foreground">No payout changes match that search.</p>
      ) : (
        <DataTable
          label="Payout reviews"
          rows={rows}
          columns={[
            { header: "Organiser", wrap: true, cell: (r) => <>{r.organizer.name}<Sub>{r.organizer.email}</Sub></> },
            {
              header: "New account",
              wrap: true,
              cell: (r) => <>{r.bankName} {r.accountNumberMasked}<Sub>{r.accountName}</Sub></>,
            },
            {
              header: "Current account",
              wrap: true,
              cell: (r) =>
                r.currentAccount ? `${r.currentAccount.bankName} ${r.currentAccount.accountNumberMasked}` : "None",
            },
            { header: "Why", wrap: true, cell: (r) => r.reviewReasons?.join(", ") || "–" },
            { header: "Asked", cell: (r) => when(r.createdAt) },
          ]}
          actions={(r) => (
            <>
              <Button size="sm" onClick={() => setActing({ id: r.id, approve: true, name: r.organizer.name })}>
                Approve
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setActing({ id: r.id, approve: false, name: r.organizer.name })}
              >
                Reject
              </Button>
            </>
          )}
        />
      )}
      {pager}
      {acting && (
        <ReasonDialog
          title={
            acting.approve
              ? `Approve ${acting.name}’s new account?`
              : `Reject ${acting.name}’s new account?`
          }
          description={
            acting.approve
              ? "It becomes their active payout account; the old one is kept as superseded."
              : "Their previous account stays active. They are told the change was rejected."
          }
          confirm={acting.approve ? "Approve" : "Reject"}
          optional={acting.approve}
          destructive={!acting.approve}
          onSubmit={async (reason) => {
            await (acting.approve
              ? admin.approvePayout(acting.id, reason)
              : admin.rejectPayout(acting.id, reason));
            toast.success(
              acting.approve
                ? "Payout account approved."
                : "Payout change rejected.",
            );
            refresh();
          }}
          onClose={() => setActing(null)}
        />
      )}
    </>
  );
}
