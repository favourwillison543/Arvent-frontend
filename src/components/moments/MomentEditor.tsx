"use client";

import { ArrowLeft, Check, Eye, FilePen, LayoutTemplate, Sparkles, Type } from "lucide-react";

import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import ThemeShell from "@/components/create-event/ThemeShell";
import { defaultDraft } from "@/components/create-event/draft";
import { fonts, themeStyle, themes } from "@/components/create-event/themes";
import { Avatar } from "@/components/ui/Avatar";
import FieldRow from "@/components/ui/FieldRow";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
import { ChipButton, RailButton } from "./MomentControls";
import { ActionRail } from "@/components/ui/ActionRail";
import Button from "@/components/ui/Button";
import { LoadingScreen } from "@/components/ui/LoadingScreen";
import NoticeScreen from "@/components/ui/NoticeScreen";

import { blankMoment, kinds, type Moment, type MomentKind } from "./data";
import EventLinkField from "./EventLinkField";
import MomentCard from "./MomentCard";
import MomentToolPanel, { type ToolPanel } from "./MomentToolPanel";
import MomentView from "./MomentView";
import { useMomentDraft } from "./useMomentDraft";
import { useAuth } from "@/hooks/useAuth";
import { useLinkableEvents, useMyMoment, useSaveMoment } from "@/hooks/useMomentManage";
import { describeError } from "@/lib/http/errorMessage";
import { momentFormSchema, type MomentFormValues } from "@/lib/validation/moment";

type Draft = MomentFormValues;

const kindIds = Object.keys(kinds) as MomentKind[];

const scrollRow =
  "flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

const toDraft = ({ kind, style, title, date, place, message, from, photo, themeId, fontId, effectId, eventId }: Moment): Draft => ({
  kind, style, title, themeId, fontId, effectId,
  date: date ?? "", place: place ?? "", message: message ?? "", from: from ?? "", photo: photo ?? "", eventId: eventId ?? "",
});

/*
  There is no form here: you type straight onto the page, and the page
  itself (theme, font, effect) changes as you pick from the side rail.
  With `momentId` it edits one of my Moments; without, it makes a new one.
*/
export default function MomentEditor({ momentId }: { momentId?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const start = params.get("kind");
  const editing = !!momentId;

  const initialKind = start && start in kinds ? (start as MomentKind) : "save-the-date";
  const { control, register, reset, setValue, handleSubmit, setError, clearErrors, formState: { errors } } = useForm<Draft>({
    resolver: zodResolver(momentFormSchema),
    defaultValues: blankMoment(initialKind),
  });
  const m = useWatch({ control }) as Draft;
  const error = errors.root?.server?.message;
  const [panel, setPanel] = useState<ToolPanel | null>(null);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const { isAuthenticated } = useAuth();
  const { save, isSaving } = useSaveMoment();
  const existing = useMyMoment(momentId);
  const { isHydrated, clear: clearDraft } = useMomentDraft(m, reset, !editing);
  const meta = kinds[m.kind];
  const { events: linkable } = useLinkableEvents(m.kind, !!meta.link);

  // Editing: fill the form once, from the saved Moment.
  const loaded = useRef(false);
  useEffect(() => {
    if (!existing.moment || loaded.current) return;
    loaded.current = true;
    reset(toDraft(existing.moment));
  }, [existing.moment, reset]);

  useEffect(() => {
    if (!panel) return;

    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPanel(null);

    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [panel]);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setValue(key, value as never, { shouldDirty: true, shouldTouch: true });

  const font = fonts.find((f) => f.id === m.fontId) ?? fonts[0];
  const theme = themes.find((t) => t.id === m.themeId) ?? themes[0];
  const card: Moment = { ...m, id: "preview", createdAt: "" };
  const event = linkable.find((item) => item.id === m.eventId);
  const status = existing.moment?.status;
  const isPublished = status === "published";

  const onPhoto = (file?: File) => {
    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => set("photo", String(reader.result));
    reader.readAsDataURL(file);
  };

  /** Signed-in organisers can keep a Moment as a private draft; a published one is open to anyone with the link. */
  const submit = (target: "draft" | "published") =>
    handleSubmit(async (values) => {
      clearErrors("root.server");
      try {
        const moment = await save({ values, status: target, id: momentId });
        if (!editing) clearDraft();
        router.push(moment.status === "published" ? `/m/${moment.id}` : "/moments/mine");
      } catch (cause) {
        setError("root.server", { message: describeError(cause, "We couldn’t save this Moment. Please try again.") });
      }
    }, () => {
      setIsPreviewing(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    })();

  const publish = () => void submit("published");
  const saveDraft = () => void submit("draft");
  const canDraft = isAuthenticated && !isPublished;
  const publishLabel = isSaving ? "Saving…" : isPublished ? "Save changes" : "Publish";

  const toggle = (p: ToolPanel) => setPanel((cur) => (cur === p ? null : p));

  if (!isHydrated || (editing && existing.loading)) return <LoadingScreen />;
  if (editing && (existing.error || !existing.moment)) {
    return (
      <NoticeScreen
        title="We couldn’t open this Moment"
        description="It may have been deleted, or it belongs to another account."
        actions={<Button href="/moments/mine">{"Back to your Moments"}</Button>}
      />
    );
  }
  if (status === "archived") {
    return (
      <NoticeScreen
        title="This Moment is archived"
        description="Restore it from your Moments to edit it again."
        actions={<Button href="/moments/mine?view=archived">{"Go to archived Moments"}</Button>}
      />
    );
  }

  if (isPreviewing) {
    return (
      <MomentView
        moment={card}
        inviteHref={m.kind === "save-the-date" && event ? `/e/${event.slug}` : undefined}
      >
        <div className="flex flex-wrap justify-center gap-3">
          {error && <p role="alert" className="w-full text-sm text-destructive">{error}</p>}
          <Button type="button" variant="outline" onClick={() => setIsPreviewing(false)}>
            Back to editing
          </Button>
          {canDraft && (
            <Button type="button" variant="outline" onClick={saveDraft} disabled={isSaving}>
              Save draft
            </Button>
          )}
          <Button type="button" onClick={publish} disabled={isSaving}>
            {publishLabel}
          </Button>
        </div>
      </MomentView>
    );
  }

  return (
    <ThemeShell draft={{ ...defaultDraft, themeId: m.themeId, effectId: m.effectId }}>
      <main className="px-4 pb-[calc(var(--app-bottom-nav-h,0px)+env(safe-area-inset-bottom)+9rem)] pt-8 sm:pt-12 lg:pb-24 lg:pr-28">
        <div className="mx-auto flex max-w-md flex-col gap-5">
          <div className="flex items-center justify-between">
            <Link
              href={isAuthenticated ? "/moments/mine" : "/moments"}
              className="ev-muted inline-flex items-center gap-1.5 text-xs font-semibold transition-colors hover:text-[color:var(--ink)]"
            >
              <ArrowLeft className="size-3.5" aria-hidden />
              Moments
            </Link>
            <span className="ev-faint text-xs">
              {meta.label}
              {status === "draft" ? " · Draft" : isPublished ? " · Published" : ""}
            </span>
          </div>

          <div className={scrollRow} role="group" aria-label="Type of Moment">
            {kindIds.map((k) => (
              <ChipButton
                key={k}
                on={m.kind === k}
                onClick={() => reset({ ...blankMoment(k), photo: m.photo, themeId: m.themeId, fontId: m.fontId, effectId: m.effectId, style: m.style })}
              >
                {kinds[k].label}
              </ChipButton>
            ))}
          </div>

          <div className="flex items-center justify-center gap-2.5">
            <span className="ev-muted text-sm">From</span>
            <Avatar name={m.from || "You"} size={28} />
            <Input
              variant="bare"
              aria-label="Your name"
              {...register("from")}
              maxLength={40}
              placeholder="Your name"
              wrapperClassName="w-40"
              className="font-semibold"
            />
          </div>

          <div className="py-3">
            <MomentCard moment={card}>
              <div className="absolute bottom-3 right-3 flex items-center gap-2">
                {m.photo && (
                  <button
                    type="button"
                    onClick={() => set("photo", "")}
                    className="rounded-full bg-white/90 px-3 py-2 text-xs font-semibold text-poster-ink"
                  >
                    Remove
                  </button>
                )}
                <label className="cursor-pointer rounded-full bg-white px-4 py-2 text-sm font-semibold text-poster-ink">
                  {m.photo ? "Change image" : "Add image"}
                  <input type="file" accept="image/*" className="sr-only" onChange={(e) => onPhoto(e.target.files?.[0])} />
                </label>
              </div>
            </MomentCard>

            {!isAuthenticated && m.photo && (
              <p className="mt-2 text-center text-2xs leading-snug text-destructive-ink">
                An image is saved through your account. Sign in before pressing
                Publish - or remove it to post the card without one.
              </p>
            )}
          </div>

          <div>
            <div className="ev-card focus-within:border-[color:var(--ink)]">
              <input
                aria-label="Title"
              {...register("title")}
              maxLength={60}
                placeholder={meta.titlePlaceholder}
                className={`ev-input w-full px-4 py-3 text-center text-3xl ${font.className}`}
              />
            </div>
            {(errors.title?.message || error) && (
              <p role="alert" className="mt-1.5 text-center text-xs text-destructive-ink">
                {errors.title?.message || error}
              </p>
            )}
          </div>

          <FieldRow top>
            <Textarea
              variant="bare"
              aria-label="Note"
              rows={4}
              {...register("message")}
              placeholder={meta.messagePlaceholder}
              className="text-center"
            />
          </FieldRow>

          <div className="grid grid-cols-2 gap-2">
            <FieldRow icon="calendar">
              <Input
                variant="bare"
                aria-label="Date"
                type="date"
                {...register("date")}
              />
            </FieldRow>
            <FieldRow icon="pin">
              <Input
                variant="bare"
                aria-label="Place"
                {...register("place")}
                placeholder="Add a place"
              />
            </FieldRow>
          </div>

          {/* The contract has no per-card visibility: a Moment is readable by
              anyone holding its link. Saying so is better than a switch that
              cannot be saved. */}
          <p className="ev-faint text-center text-2xs leading-relaxed">
            {canDraft
              ? "A draft stays private. Once published, anyone with the link can open this card."
              : "Anyone with the link can open this card."}
          </p>

          <EventLinkField
            kind={m.kind}
            value={m.eventId}
            current={existing.moment?.event}
            onChange={(id) => set("eventId", id)}
          />
        </div>
      </main>

      {panel && (
        <MomentToolPanel
          panel={panel}
          look={{ themeId: m.themeId, fontId: m.fontId, effectId: m.effectId, style: m.style }}
          onPick={(key, value) => set(key, value as Draft[typeof key])}
          onClose={() => setPanel(null)}
        />
      )}

      {/* Side rail on desktop, bottom bar on phones */}
      <ActionRail label="Moment tools">
        <RailButton
          label="Theme"
          on={panel === "theme"}
          onClick={() => toggle("theme")}
          icon={<span className="size-[1.4rem] rounded-full border" style={{ ...themeStyle(theme), borderColor: "var(--line)" }} />}
        />

        <RailButton label="Font" on={panel === "font"} onClick={() => toggle("font")} icon={<Type className="size-4" aria-hidden />} />
        <RailButton label="Effect" on={panel === "effect"} onClick={() => toggle("effect")} icon={<Sparkles className="size-4" aria-hidden />} />
        <RailButton label="Card" on={panel === "card"} onClick={() => toggle("card")} icon={<LayoutTemplate className="size-4" aria-hidden />} />

        <RailButton label="Preview" onClick={() => setIsPreviewing(true)} icon={<Eye className="size-4" aria-hidden />} />

        {canDraft && (
          <RailButton label="Save draft" onClick={saveDraft} disabled={isSaving} icon={<FilePen className="size-4" aria-hidden />} />
        )}

        <RailButton label={isPublished ? "Save" : "Publish"} onClick={publish} disabled={isSaving} icon={<span className="grid size-[1.4rem] place-items-center rounded-full bg-foreground text-background"><Check className="size-3.5" strokeWidth={3} aria-hidden /></span>} />
      </ActionRail>
    </ThemeShell>
  );
}
