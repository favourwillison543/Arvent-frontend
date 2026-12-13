"use client";

import { useQuery } from "@tanstack/react-query";

import { getPublicGuestList } from "@/lib/api/public";
import { GuestAvatar } from "@/components/ui/GuestAvatar";

/**
 * "Who’s coming" on the invitation: how many people are going and the drawn
 * portraits of the guests, only when the host turned on "Show guest list".
 * Nothing renders otherwise, and the API never sends surnames, emails or phone
 * numbers — the portrait is picked from the first name, not from a photo.
 */
export default function InvitationGuestList({ slug }: { slug: string }) {
  const { data } = useQuery({
    queryKey: ["public-guest-list", slug],
    queryFn: () => getPublicGuestList(slug),
    enabled: !!slug,
    staleTime: 15_000,
  });

  if (!data?.visible || data.peopleGoing === 0) return null;

  const { peopleGoing, guests } = data;

  /* Ten faces, then a count of the people they don't cover. The faces are drawn
     portraits (`GuestAvatar`), so the strip is the same shape on every
     invitation and no real photo is ever needed — and each one is announced with
     the guest's name, which is all the API sends. */
  const faces = guests.slice(0, 10);
  const inFaces = faces.reduce((total, guest) => total + guest.partySize, 0);
  const more = Math.max(0, peopleGoing - inFaces);

  return (
    <section aria-labelledby="whos-coming" className="">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 id="whos-coming" className="font-display text-base lg:text-xl font-bold">
            Guest List
          </h2>
          <p className="ev-muted text-xs">
            <span className="font-semibold">{peopleGoing}</span>{" "}
            {peopleGoing === 1 ? "person going" : "people going"}
          </p>
        </div>
      </div>

      <ul className="mt-2 -space-x-3 flex items-center">
        {faces.map((guest, index) => (
          <li key={`${guest.name}-${index}`} className="relative">
            <GuestAvatar
              name={guest.name}
              size={48}
              label={
                guest.partySize > 1
                  ? `${guest.name} and ${guest.partySize - 1} more`
                  : guest.name
              }
              className="ring-2 ring-[color:var(--ink)]/15"
            />
            {guest.partySize > 1 && (
              <span
                aria-hidden="true"
                className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full bg-[color:var(--ink)] text-[10px] font-bold text-[color:var(--inv)]"
              >
                +{guest.partySize - 1}
              </span>
            )}
          </li>
        ))}

        {more > 0 && (
          <li className="relative">
            <span className="grid size-12 place-items-center rounded-full bg-[color:var(--ink)] text-xs font-bold text-[color:var(--inv)] ring-2 ring-[color:var(--ink)]/15">
              +{more}
            </span>
          </li>
        )}
      </ul>
    </section>
  );
}
