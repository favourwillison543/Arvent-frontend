"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import Button from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { QueryTable, Sub } from "@/components/ui/DataTable";
import Input from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { admin, type WaitlistQuestion, type WaitlistRole } from "@/lib/api/admin";
import { describeError } from "@/lib/http/errorMessage";
import { downloadFile } from "@/lib/utils/download";

import { useList, when } from "./kit";
import { loadError } from "@/lib/http/queryState";

const ROLES: [WaitlistRole, string][] = [
  ["host", "Hosts"],
  ["planner", "Planners"],
  ["guest", "Guests"],
];

/**
 * Who joined the waitlist and what they answered. This is the only place the
 * results can be read or exported; the API checks admin access on every call
 * and audit-logs each view and each export.
 */
export function Waitlist() {
  const [role, setRole] = useState<WaitlistRole | undefined>();
  const [q, setQ] = useState("");
  const [exporting, setExporting] = useState(false);
  const summary = useQuery({
    queryKey: ["admin", "waitlist-summary", role],
    queryFn: () => admin.waitlistSummary(role),
  });
  const people = useList("waitlist", admin.waitlistEntries, { role, q: q.trim() });

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          People who signed up before launch, and their answers.
        </p>
        <Button size="sm" variant="outline" onClick={() => setExporting(true)}>
          Export
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <Chip selected={!role} onClick={() => setRole(undefined)}>
          Everyone
        </Chip>
        {ROLES.map(([id, text]) => (
          <Chip key={id} selected={role === id} onClick={() => setRole(id)}>
            {text}
          </Chip>
        ))}
      </div>

      {summary.isLoading ? (
        <SkeletonRows count={1} />
      ) : loadError(summary) || !summary.data ? (
        <p role="alert" className="text-sm text-destructive">
          {describeError(summary.error, "We couldn’t load the waitlist.")}
        </p>
      ) : (
        <>
          <dl className="flex flex-wrap gap-x-8 gap-y-3">
            {(
              [
                ["Signed up", summary.data.total],
                ["Want the beta", summary.data.wantsBeta],
                ["Open to an interview", summary.data.wantsInterview],
                ["Referred by someone", summary.data.referred],
              ] as const
            ).map(([text, n]) => (
              <div key={text}>
                <dd className="font-display text-2xl font-bold tabular-nums">{n}</dd>
                <dt className="text-xs text-muted-foreground">{text}</dt>
              </div>
            ))}
          </dl>
          <details className="rounded-panel border border-border bg-surface px-4 py-3">
            <summary className="cursor-pointer text-sm font-semibold">Answers by question</summary>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              {summary.data.questions
                .filter((question) => question.responses > 0)
                .map((question) => (
                  <Answers key={question.id} question={question} />
                ))}
            </div>
          </details>
        </>
      )}

      <div>
        <Input
          aria-label="Search by name, email or city"
          placeholder="Search by name, email or city"
          wrapperClassName="mb-4 w-full sm:w-72"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <QueryTable
          label="Waitlist"
          list={people}
          empty="Nobody here yet."
          columns={[
            { header: "Name", wrap: true, cell: (p) => <>{p.name}<Sub>{p.email}</Sub></> },
            { header: "Phone", cell: (p) => p.phone ?? "–" },
            { header: "City", wrap: true, cell: (p) => p.city },
            { header: "Role", cell: (p) => <span className="capitalize">{p.role}</span> },
            { header: "Joined", cell: (p) => when(p.createdAt) },
          ]}
        />
      </div>

      {exporting && <ExportDialog onClose={() => setExporting(false)} />}
    </section>
  );
}

function Answers({ question }: { question: WaitlistQuestion }) {
  const rows: [string, string | number][] = question.options
    ? question.options.map((o) => [o.label, o.count])
    : question.byCurrency
      ? Object.entries(question.byCurrency).map(([currency, v]) => [
          `Median (${currency})`,
          v.median?.toLocaleString("en-NG") ?? "–",
        ])
      : question.average != null
        ? [["Average", question.average]]
        : [];

  return (
    <div>
      <h3 className="text-sm font-semibold">{question.label}</h3>
      <p className="text-xs text-muted-foreground">
        {question.responses} {question.responses === 1 ? "answer" : "answers"}
        {rows.length === 0 && " · read them in the export"}
      </p>
      <ul className="mt-2 space-y-1 text-sm">
        {rows.map(([text, value]) => (
          <li key={text} className="flex justify-between gap-4">
            <span className="text-muted-foreground">{text}</span>
            <span className="tabular-nums">{value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ExportDialog({ onClose }: { onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    setBusy(true);
    setError("");
    try {
      const csv = await admin.exportWaitlist();
      const day = new Date().toISOString().slice(0, 10);
      downloadFile(`arvent-waitlist-${day}.csv`, csv, "text/csv;charset=utf-8");
      toast.success("Waitlist exported.");
      onClose();
    } catch (cause) {
      setError(describeError(cause, "We couldn’t export the waitlist."));
      setBusy(false);
    }
  };

  return (
    <Modal title="Export the whole waitlist?" onClose={onClose}>
      <p className="text-sm text-muted-foreground">
        The file holds everyone’s name, email, phone number and answers. The export is recorded in the
        audit log under your name.
      </p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" disabled={busy} onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={busy} onClick={() => void run()}>
          {busy ? "Exporting…" : "Export"}
        </Button>
      </div>
    </Modal>
  );
}
