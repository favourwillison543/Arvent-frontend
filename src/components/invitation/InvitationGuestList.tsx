"use client";

import { useQuery } from "@tanstack/react-query";

import { getPublicGuestList } from "@/lib/api/public";

/**
 * "Who's coming" on the invitation: how many people are going and their first
 * names, only when the host turned on "Show guest list". Nothing renders
 * otherwise, and the API never sends surnames, emails or phone numbers.
 */
export default function InvitationGuestList({ slug }: { slug: string }) {
  const { data } = useQuery({
    queryKey: ["public-guest-list", slug],
    queryFn: () => getPublicGuestList(slug),
    enabled: !!slug,
    staleTime: 15_000,
  });

  if (!data?.visible || data.peopleGoing === 0) return null;

  const { peopleGoing, guests, guestsGoing, truncated } = data;
  const more = guestsGoing - guests.length;

  return (
    <section aria-labelledby="whos-coming" className="ev-panel rounded-panel p-5">
      <h2 id="whos-coming" className="font-display text-lg font-bold">
        Who’s coming
      </h2>
      <p className="ev-muted mt-1 text-sm">
        {peopleGoing} {peopleGoing === 1 ? "person is" : "people are"} going
      </p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {guests.map((guest, index) => (
          <li
            key={`${guest.name}-${index}`}
            className="rounded-full border border-[color:var(--line)] px-3 py-1 text-sm"
          >
            {guest.name}
            {guest.partySize > 1 && <span className="ev-muted"> +{guest.partySize - 1}</span>}
          </li>
        ))}
        {truncated && more > 0 && <li className="ev-muted px-1 py-1 text-sm">and {more} more</li>}
      </ul>
    </section>
  );
}
