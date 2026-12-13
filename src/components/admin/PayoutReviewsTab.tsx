"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import Button from "@/components/ui/Button";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { admin } from "@/lib/api/admin";
import { when, Row, ReasonDialog, useRefresh } from "./kit";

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

  if (query.isLoading) return <SkeletonRows count={3} />;
  const items = query.data?.items ?? [];
  if (items.length === 0)
    return (
      <p className="text-sm text-muted-foreground">
        No payout changes are waiting for review.
      </p>
    );

  return (
    <>
      <ul className="divide-y divide-border rounded-panel border border-border bg-surface">
        {items.map((r) => (
          <Row
            key={r.id}
            title={`${r.organizer.name} · ${r.organizer.email}`}
            meta={
              <>
                New: {r.bankName} {r.accountNumberMasked} ({r.accountName})
                {r.currentAccount &&
                  ` · Current: ${r.currentAccount.bankName} ${r.currentAccount.accountNumberMasked}`}
                {r.reviewReasons?.length
                  ? ` · ${r.reviewReasons.join(", ")}`
                  : ""}
                {` · ${when(r.createdAt)}`}
              </>
            }
            actions={
              <>
                <Button
                  size="sm"
                  onClick={() =>
                    setActing({
                      id: r.id,
                      approve: true,
                      name: r.organizer.name,
                    })
                  }
                >
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    setActing({
                      id: r.id,
                      approve: false,
                      name: r.organizer.name,
                    })
                  }
                >
                  Reject
                </Button>
              </>
            }
          />
        ))}
      </ul>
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
