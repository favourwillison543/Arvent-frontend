"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { admin, type AdminRequest, type AdminUser } from "@/lib/api/admin";
import { describeError } from "@/lib/http/errorMessage";

import { ReasonDialog, Row, useRefresh, when } from "./kit";

/**
 * Who can use operations. Only admins see this. A new admin needs a verified,
 * unsuspended account and the one-time code the API sends to Arvent's approval
 * address; the owner and the last admin can't be removed, and every step is
 * audit-logged.
 */
export function Admins({ myEmail }: { myEmail: string }) {
  const refresh = useRefresh();
  const query = useQuery({ queryKey: ["admin", "admins"], queryFn: admin.admins });
  const [email, setEmail] = useState("");
  const [promoting, setPromoting] = useState(false);
  const [revoking, setRevoking] = useState<AdminUser | null>(null);
  const items = query.data?.items ?? [];
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  return (
    <section className="space-y-6">
      <p className="text-sm text-muted-foreground">
        People who can open operations. Every new admin is approved by Arvent’s owner with a one-time code.
      </p>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (validEmail) setPromoting(true);
        }}
      >
        <Input
          label="Make an existing account an admin"
          type="email"
          placeholder="name@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          wrapperClassName="min-w-64 flex-1"
        />
        <Button type="submit" disabled={!validEmail}>
          Request
        </Button>
      </form>

      {query.data?.waiting.map((request) => (
        <ApprovalCode key={request.requestId} request={request} onDone={refresh} />
      ))}

      {query.isLoading ? (
        <SkeletonRows count={2} />
      ) : (
        <ul className="divide-y divide-border rounded-panel border border-border bg-surface">
          {items.map((a) => (
            <Row
              key={a.id}
              title={`${a.name}${a.email === myEmail ? " (you)" : ""}${a.isOwner ? " · Owner" : ""}`}
              meta={`${a.email} · since ${when(a.createdAt)}${a.suspendedAt ? " · suspended" : ""}`}
              actions={
                !a.isOwner && (
                  <Button size="sm" variant="ghost" disabled={items.length <= 1} onClick={() => setRevoking(a)}>
                    Remove admin
                  </Button>
                )
              }
            />
          ))}
        </ul>
      )}
      {items.length === 1 && !items[0].isOwner && (
        <p className="text-xs text-muted-foreground">The last admin can’t be removed. Add someone else first.</p>
      )}

      {promoting && (
        <ReasonDialog
          title={`Ask to make ${email.trim()} an admin?`}
          description="They would get full access to operations: payouts, refunds, suspensions, the waitlist and the audit log. Arvent’s owner gets a one-time code by email, and nothing changes until you enter it."
          confirm="Send for approval"
          onSubmit={async (reason) => {
            await admin.requestAdmin(email.trim(), reason);
            toast.success("Sent for approval.");
            setEmail("");
            refresh();
          }}
          onClose={() => setPromoting(false)}
        />
      )}
      {revoking && (
        <ReasonDialog
          title={`Remove ${revoking.name} as an admin?`}
          description={
            revoking.email === myEmail
              ? "You’ll lose access to operations straight away."
              : "Their access to operations ends straight away. Their organiser account stays."
          }
          confirm="Remove admin"
          destructive
          onSubmit={async (reason) => {
            await admin.revokeAdmin(revoking.id, reason);
            toast.success("Admin removed.");
            refresh();
          }}
          onClose={() => setRevoking(null)}
        />
      )}
    </section>
  );
}

/** The second half of a request: the owner's code, entered by the admin who asked. */
function ApprovalCode({ request, onDone }: { request: AdminRequest; onDone: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await admin.confirmAdmin(request.requestId, code);
      toast.success(`${request.name} is now an admin.`);
      onDone();
    } catch (cause) {
      setError(describeError(cause, "That code didn’t work."));
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="space-y-3 rounded-panel border border-border bg-surface p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (code.length === 6) void submit();
      }}
    >
      <div>
        <h3 className="text-sm font-semibold">Waiting for approval: {request.name}</h3>
        <p className="text-xs text-muted-foreground">
          {request.email} · Ask Arvent’s owner for the 6-digit code. It works once, until{" "}
          {new Date(request.expiresAt).toLocaleTimeString("en-NG", { timeStyle: "short" })}.
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Input
          label="Approval code"
          inputMode="numeric"
          autoComplete="off"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          wrapperClassName="max-w-40"
        />
        <Button type="submit" disabled={busy || code.length !== 6}>
          {busy ? "Checking…" : "Add admin"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
