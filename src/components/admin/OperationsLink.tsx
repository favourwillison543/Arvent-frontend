"use client";

import { useQuery } from "@tanstack/react-query";

import Button from "@/components/ui/Button";
import SectionHeader from "@/components/ui/SectionHeader";
import { admin } from "@/lib/api/admin";

/**
 * Shown only to Arvent admins (a database role): the API answers /admin for
 * them and 404s for everyone else, so this renders nothing for organisers.
 * The console's path is a secret the API sends with that answer.
 */
export default function OperationsLink() {
  const query = useQuery({
    queryKey: ["admin", "me"],
    queryFn: admin.me,
    retry: false,
    staleTime: 5 * 60_000,
  });
  if (!query.data?.consoleKey) return null;

  return (
    <section className="scroll-mt-6 rounded-panel border border-border bg-surface p-5 sm:p-7">
      <SectionHeader
        align="start"
        eyebrow="Arvent team"
        title="Operations"
        description="Payouts, payments, refunds, webhooks and organisers. You’ll confirm with a code we email you."
        actions={
          <Button href={`/ops/${query.data.consoleKey}`} size="sm">
            Open
          </Button>
        }
      />
    </section>
  );
}
