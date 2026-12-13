import { endpoints } from "@/lib/api/endpoints";
import { http } from "@/lib/http/client";
import type { CreateMomentInput, Moment, MomentKind } from "@/lib/types/moment";
import { asPage } from "@/lib/utils/list";

export type GetMomentsParams = {
  /** One kind at a time - the wall's filter chips. */
  kind?: string;
  /** `archived` lists archived Moments; the default is drafts and published ones. */
  view?: "active" | "archived";
  /** The wall is capped rather than paged; the teaser asks for a few. */
  limit?: number;
};

/** `GET /moments` is the shared wall: public cards only, newest first. */
export async function getMoments(params?: GetMomentsParams) {
  const searchParams = new URLSearchParams();

  if (params?.kind) {
    searchParams.set("kind", params.kind);
  }

  if (params?.view) {
    searchParams.set("view", params.view);
  }

  if (params?.limit) {
    searchParams.set("limit", String(params.limit));
  }

  const query = searchParams.toString();
  const path = `${endpoints.moments.list}${query ? `?${query}` : ""}`;

  // A cursor page like every other list: `{ items, nextCursor }`.
  return asPage<Moment>(await http.get<unknown>(path), `GET ${path}`);
}

export function getPublicMoment(id: string) {
  return http.get<Moment>(endpoints.public.moment(id));
}

/**
 * The twelve fields of `CreateMomentDto`, named one by one.
 *
 * A spread would forward whatever the caller happens to hold, and the DTO
 * whitelist answers an unknown key with `400 property x should not exist` —
 * which is exactly how the editor once failed (`visibility`). Naming the fields
 * makes an extra key impossible to send.
 */
function toCreateMomentBody(input: CreateMomentInput): CreateMomentInput {
  return {
    kind: input.kind,
    style: input.style,
    title: input.title,
    date: input.date,
    place: input.place,
    message: input.message,
    from: input.from,
    photo: input.photo,
    themeId: input.themeId,
    fontId: input.fontId,
    effectId: input.effectId,
    eventId: input.eventId,
  };
}

/** `status: "draft"` keeps it private until published (signed-in only). */
export function createPublicMoment(input: CreateMomentInput, status?: "draft" | "published") {
  return http.post<Moment>(endpoints.moments.create, { ...toCreateMomentBody(input), ...(status ? { status } : {}) });
}

/** One of my Moments in any state, for editing and preview. */
export function getMyMoment(id: string) {
  return http.get<Moment>(endpoints.moments.item(id));
}

export function updateMoment(id: string, input: CreateMomentInput) {
  return http.patch<Moment>(endpoints.moments.item(id), toCreateMomentBody(input));
}

export type MomentLifecycleAction = "publish" | "archive" | "restore";

export function changeMomentStatus(id: string, action: MomentLifecycleAction) {
  return http.post<Moment>(`${endpoints.moments.item(id)}/${action}`);
}

export type LinkableEvent = { id: string; name: string; slug: string; startAt: string | null; endAt: string | null };

/** Only my events this type may link to (Save the Date: upcoming; Thank You: ended; others: none). */
export function getLinkableEvents(kind: MomentKind) {
  return http.get<{ rule: "upcoming" | "ended" | null; items: LinkableEvent[] }>(
    `${endpoints.moments.list}/linkable-events?kind=${kind}`,
  );
}

