"use client";
import { Banknote, ImagePlus, PiggyBank, Plus, X } from "lucide-react";
import { startTransition, useActionState, useEffect, useState, useTransition } from "react";
import { createEventAction, deleteEventAction, saveEventDetails } from "@/app/actions/events";
import { BANKS, EVENT_ICONS, EVENT_TYPES, TEMPLATES, type BankId, type EventType, type TemplateId } from "@/lib/config";
import { useI18n } from "@/lib/i18n/client";
import { DEFAULT_COVER_CROP, formatEventDate, isVideoFile, normTime, videoSrc } from "@/lib/event-utils";
import type { CoverCrop, TimelineItem } from "@/lib/data/types";
import { useToast } from "@/components/toast";
import { Ornament } from "@/components/ornament";
import { GuestPreview } from "@/components/guest-preview";
import { WeddingNames } from "@/components/wedding-names";
import { ImageUploader } from "@/components/uploader";
import { CoverFramer } from "@/components/cover-image";
import { VideoUploader } from "@/components/video-uploader";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";

function Field({ label, children, className, hint }: { label: string; children: React.ReactNode; className?: string; hint?: string }) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}

/**
 * Submits through the action without React's automatic form reset,
 * so what the user typed stays in the fields after saving or after an error.
 */
/** Native date inputs follow the browser's locale (06/12 can read as 6 December), so echo the date in words. */
function DateInput({ defaultValue = "", className, name = "date", required = true, label }: { defaultValue?: string; className?: string; name?: string; required?: boolean; label?: string }) {
  const { t, locale } = useI18n();
  const [v, setV] = useState(defaultValue);
  const words = v ? formatEventDate(`${v}T12:00:00+04:00`, locale).date : "";
  return (
    <span className="block space-y-1">
      <Input name={name} type="date" required={required} value={v} onChange={(e) => setV(e.target.value)} aria-label={label ?? t.event.date} className={className} />
      {words && <span className="block text-sm capitalize text-muted-foreground">{words}</span>}
    </span>
  );
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"));

/**
 * 24-hour time as hour + minute selects: native time inputs show AM/PM on many phones, and numeric
 * keyboards on many Androids have no ":" for a typed time. Posts "HH:MM" (or "") under `name`.
 */
function TimeInput({ name = "time", value, defaultValue = "", onChange, className, "aria-label": ariaLabel }: {
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (v: string) => void;
  className?: string;
  "aria-label"?: string;
}) {
  const { t } = useI18n();
  const [own, setOwn] = useState(defaultValue);
  const raw = value ?? own;
  const [h = "", m = ""] = normTime(raw).split(":").filter(Boolean);
  const set = (hh: string, mm: string) => {
    const v = hh ? `${hh}:${mm || "00"}` : "";
    setOwn(v);
    onChange?.(v);
  };
  const label = ariaLabel ?? t.event.time;
  // min-w keeps both digits plus the native arrow visible on narrow phones ("02", never "0").
  const cls = "h-full min-w-[4.5rem] flex-1 pl-3 pr-2 text-base tabular-nums";
  return (
    <span role="group" aria-label={label} className={cn("flex items-center gap-1", className)}>
      {/* A saved value that isn't a time (old free text) is kept as is until the host picks one. */}
      {name && <input type="hidden" name={name} value={normTime(raw) || raw} />}
      <NativeSelect value={h} onChange={(ev) => set(ev.target.value, m)} aria-label={`${label}: ${t.event.hour}`} className={cls}>
        <option value="">--</option>
        {HOURS.map((x) => <option key={x} value={x}>{x}</option>)}
      </NativeSelect>
      <span aria-hidden className="font-semibold">:</span>
      <NativeSelect value={m} disabled={!h} onChange={(ev) => set(h, ev.target.value)} aria-label={`${label}: ${t.event.minute}`} className={cls}>
        <option value="">--</option>
        {/* Keep an exact saved minute (e.g. 18:07) selectable. */}
        {(m && !MINUTES.includes(m) ? [...MINUTES, m].sort() : MINUTES).map((x) => <option key={x} value={x}>{x}</option>)}
      </NativeSelect>
    </span>
  );
}

export function keepValues(action: (fd: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
}

export function CreateEventForm() {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(createEventAction, undefined);
  const [type, setType] = useState<EventType>("wedding");
  return (
    <form onSubmit={keepValues(action)} className="space-y-3">
      <input type="hidden" name="type" value={type} />
      <div className="flex flex-wrap gap-1.5">
        {EVENT_TYPES.map((x) => (
          <button
            key={x}
            type="button"
            onClick={() => setType(x)}
            aria-pressed={type === x}
            className={cn("min-h-11 rounded-full border px-4 text-sm transition", type === x ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-gold")}
          >
            {EVENT_ICONS[x]} {t.eventTypes[x]}
          </button>
        ))}
      </div>
      <Field label={t.event.title}><Input name="title" required placeholder={t.event.titlePlaceholder[type]} className="h-11 bg-card" /></Field>
      <Field label={t.event.hosts}><Input name="hosts" placeholder={t.event.hostsPlaceholder[type]} className="h-11 bg-card" /></Field>
      {/* Stacked on phones so the time selects are never squeezed by the date field. */}
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <Field label={t.event.date}><DateInput className="h-11 bg-card" /></Field>
        <Field label={t.event.time}><TimeInput defaultValue="18:00" className="h-11 bg-card" /></Field>
      </div>
      <Field label={t.event.locationName}><Input name="locationName" placeholder={t.event.locationPlaceholder[type]} className="h-11 bg-card" /></Field>
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" disabled={pending} className="h-11 w-full rounded-full">{pending ? t.common.loading : <><Plus aria-hidden className="size-4" /> {t.dash.create}</>}</Button>
    </form>
  );
}

export type EventFormValues = {
  type: EventType;
  title: string;
  hosts: string;
  date: string;
  time: string;
  locationName: string;
  address: string;
  mapUrl: string;
  message: string;
  template: TemplateId;
  coverUrl: string;
  coverCrop: CoverCrop;
  videoUrl: string;
  rsvpDeadline: string;
  timeline: TimelineItem[];
  giftEnabled: boolean;
  adultsOnly: boolean;
  giftTitle: string;
  giftBank: BankId;
  giftIban: string;
  giftHolder: string;
  giftFee: string;
};

export function EventDetailsForm({ eventId, initial, pro, inviteUrl, share }: { eventId: string; initial: EventFormValues; pro: boolean; inviteUrl: string; share?: React.ReactNode }) {
  const { t } = useI18n();
  const toast = useToast();
  const e = t.event;
  const [state, action, pending] = useActionState(saveEventDetails.bind(null, eventId), undefined);
  // The type is chosen once, at creation: switching it later would silently change age groups, rules and templates.
  const type = initial.type;
  const [template, setTemplate] = useState(initial.template);
  const [hosts, setHosts] = useState(initial.hosts);
  const [title, setTitle] = useState(initial.title);
  // The playful kids template is for birthdays and other parties, never weddings.
  const templates = TEMPLATES.filter((x) => x !== "kids" || type !== "wedding");
  const [cover, setCover] = useState(initial.coverUrl);
  const [crop, setCrop] = useState(initial.coverCrop);
  const [video, setVideo] = useState(initial.videoUrl);
  const [timeline, setTimeline] = useState<(TimelineItem & { key: number })[]>(initial.timeline.map((x, i) => ({ ...x, time: normTime(x.time) || x.time, key: i })));
  const [giftEnabled, setGiftEnabled] = useState(initial.giftEnabled);

  // Remembers which save result the last edit came after: a later successful save clears it, a failed one keeps it.
  const [editedAfter, setEditedAfter] = useState<typeof state | "none">("none");
  const edited = editedAfter !== "none" && (editedAfter === state || !state?.ok);
  const dirty =
    edited ||
    type !== initial.type ||
    template !== initial.template ||
    cover !== initial.coverUrl ||
    (["x", "y", "scale", "rotate"] as const).some((k) => crop[k] !== initial.coverCrop[k]) ||
    JSON.stringify(timeline.map(({ time, title, place }) => [time, title, place || ""])) !== JSON.stringify(initial.timeline.map(({ time, title, place }) => [normTime(time) || time, title, place || ""]));

  useEffect(() => {
    if (state?.ok) toast(t.common.saved);
  }, [state, toast, t.common.saved]);

  // Warn before a reload, tab close or in-app link (dashboard tabs) drops unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const warn = (ev: BeforeUnloadEvent) => ev.preventDefault();
    const onClick = (ev: MouseEvent) => {
      const a = (ev.target as Element | null)?.closest?.("a[href]");
      if (!a || a.getAttribute("target") === "_blank" || ev.metaKey || ev.ctrlKey) return;
      if (!window.confirm(t.event.leaveUnsaved)) {
        ev.preventDefault();
        ev.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, t.event.leaveUnsaved]);

  const setItem = (key: number, k: keyof TimelineItem, v: string) => setTimeline((tl) => tl.map((x) => (x.key === key ? { ...x, [k]: v } : x)));

  return (
    <>
    <form onSubmit={keepValues(action)} onChange={() => setEditedAfter(state)} className="space-y-6">
      <input type="hidden" name="template" value={template} />
      <input type="hidden" name="coverUrl" value={cover} />
      <input type="hidden" name="coverCrop" value={JSON.stringify(crop)} />
      <input type="hidden" name="videoUrl" value={video} />
      <input type="hidden" name="timeline" value={JSON.stringify(timeline.map(({ time, title, place }) => ({ time, title, place: place || undefined })))} />

      <section className="space-y-4 rounded-2xl border bg-card p-5">
        {/* Read-only: not a form control, so a plain block instead of a <label>. */}
        <div className="space-y-1.5">
          <p className="text-sm font-medium">{e.type}</p>
          <p className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-gold/50 bg-champagne px-4 text-sm font-medium">
            {EVENT_ICONS[type]} {t.eventTypes[type]}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={e.title}><Input name="title" defaultValue={initial.title} onChange={(ev) => setTitle(ev.target.value)} required maxLength={120} className="h-11" /></Field>
          <Field label={e.hosts}><Input name="hosts" defaultValue={initial.hosts} onChange={(ev) => setHosts(ev.target.value)} placeholder={e.hostsPlaceholder[type]} maxLength={120} className="h-11" /></Field>
          <Field label={e.date}><DateInput defaultValue={initial.date} className="h-11" /></Field>
          <Field label={e.time}><TimeInput defaultValue={initial.time} className="h-11" /></Field>
          <Field label={e.locationName}><Input name="locationName" defaultValue={initial.locationName} placeholder={e.locationPlaceholder[type]} maxLength={160} className="h-11" /></Field>
          <Field label={e.address}><Input name="address" defaultValue={initial.address} maxLength={200} className="h-11" /></Field>
          <Field label={e.mapUrl} className="sm:col-span-2"><Input name="mapUrl" defaultValue={initial.mapUrl} placeholder="https://maps.app.goo.gl/…" className="h-11" /></Field>
          <Field label={e.deadline}><DateInput name="rsvpDeadline" required={false} label={e.deadline} defaultValue={initial.rsvpDeadline} className="h-11" /></Field>
        </div>
        <Field label={type === "wedding" ? e.messageWedding : e.message}><Textarea name="message" defaultValue={initial.message} placeholder={e.messagePlaceholder} rows={4} maxLength={1500} /></Field>
        {type === "wedding" && (
          <label className="flex items-start gap-3 rounded-xl border p-3">
            <input type="checkbox" name="adultsOnly" defaultChecked={initial.adultsOnly} className="mt-1 size-4 accent-[var(--primary)]" />
            <span>
              <span className="block font-medium">{e.adultsOnly}</span>
              <span className="block text-sm text-muted-foreground">{e.adultsOnlyHint}</span>
            </span>
          </label>
        )}
      </section>

      <section className="space-y-3 rounded-2xl border bg-card p-5">
        <h3 className="font-semibold">{e.timeline}</h3>
        {timeline.map((item) => (
          <div key={item.key} className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[auto_1fr_1fr_auto]">
            <TimeInput name="" value={item.time} onChange={(v) => setItem(item.key, "time", v)} aria-label={e.timelineTime} className="h-11 justify-self-start" />
            <Input value={item.title} onChange={(ev) => setItem(item.key, "title", ev.target.value)} placeholder={e.timelineTitle} aria-label={e.timelineTitle} maxLength={120} className="col-span-2 h-11 sm:col-span-1" />
            <Input value={item.place ?? ""} onChange={(ev) => setItem(item.key, "place", ev.target.value)} placeholder={e.timelinePlace} aria-label={e.timelinePlace} maxLength={120} className="col-span-2 h-11 sm:col-span-1" />
            <button type="button" onClick={() => setTimeline((tl) => tl.filter((x) => x.key !== item.key))} aria-label={`${t.common.delete}: ${item.title || item.time || e.timeline}`} className="row-start-1 flex min-w-11 items-center justify-center rounded-lg px-2 text-muted-foreground hover:text-destructive sm:row-start-auto [grid-column:2] sm:[grid-column:auto]"><X aria-hidden className="size-4" /></button>
          </div>
        ))}
        {timeline.length < 20 && (
          <Button type="button" variant="outline" className="rounded-full" onClick={() => setTimeline((tl) => [...tl, { key: Date.now(), time: "", title: "" }])}>
            {e.addTimeline}
          </Button>
        )}
      </section>

      <section className="space-y-4 rounded-2xl border bg-card p-5">
        <Field label={e.template}>
          <div className={cn("grid grid-cols-2 gap-2", templates.length === 4 ? "sm:grid-cols-4" : "sm:grid-cols-3")}>
            {templates.map((x) => (
              <button key={x} type="button" onClick={() => setTemplate(x)} aria-pressed={template === x}
                className={cn("overflow-hidden rounded-xl border-2 text-sm transition", template === x ? "border-primary" : "border-transparent hover:border-gold")}>
                <div className={`tpl-${x} p-2`}>
                  <div className="tpl-frame tpl-mini flex h-24 flex-col items-center justify-center rounded-md bg-card/70">
                    <span className={cn("tpl-heading text-lg leading-none", type === "wedding" && "wedding-names text-2xl")}>Aa</span>
                    <Ornament template={x} className="mt-1 scale-75" />
                  </div>
                </div>
                <p className={cn("py-1.5", template === x && "font-semibold text-primary")}>{e.templates[x]}</p>
              </button>
            ))}
          </div>
        </Field>
        {/* Live preview of the invitation header with the chosen template. */}
        <div>
          <p className="mb-1.5 text-sm font-medium">{e.livePreview}</p>
          <div className={cn(`tpl-${template}`, "rounded-2xl p-3")} aria-live="polite">
            <div className="tpl-frame @container rounded-xl bg-card/85 px-5 py-6 text-center">
              <p className={cn("text-sm tpl-accent", type === "wedding" && "wedding-greeting text-base")}>{t.eventTypes[type]} · {t.invite.invited}</p>
              <p className={cn("tpl-heading mt-2 text-balance leading-tight", type === "wedding" ? "wedding-names text-4xl" : "text-[clamp(1.25rem,9cqi,1.875rem)] break-normal hyphens-none")}>
                {type === "wedding" && hosts ? <WeddingNames text={hosts} /> : title || e.title}
              </p>
              <Ornament template={template} className="my-4" />
              <p className="text-sm font-medium tpl-accent">{t.invite.when}</p>
            </div>
          </div>
        </div>
        <Field label={e.cover}>
          {cover ? (
            <div className="space-y-3">
              {/* Same 16:10 frame and transform as the invitation hero. */}
              <CoverFramer src={cover} crop={crop} onChange={setCrop} className="max-w-md" />
              <div className="flex flex-wrap items-start gap-2">
                <ImageUploader onUploaded={(url) => { setCover(url); setCrop(DEFAULT_COVER_CROP); }} label={e.replaceCover} />
                <Button type="button" variant="outline" onClick={() => setCover("")}
                  className="border-border text-muted-foreground hover:border-destructive/50 hover:bg-destructive/5 hover:text-destructive">
                  <X aria-hidden className="size-4" /> {e.removeCover}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex aspect-[16/10] w-full max-w-md flex-col items-center justify-center gap-2 rounded-xl border border-gold/70 bg-champagne/60 p-6 text-center outline outline-1 -outline-offset-8 outline-gold/30">
              <ImagePlus aria-hidden className="size-8 text-gold" strokeWidth={1.5} />
              <p className="font-heading text-lg">{e.coverEmpty}</p>
              <p className="max-w-xs text-sm text-muted-foreground">{e.coverHint}</p>
              <ImageUploader onUploaded={(url) => { setCover(url); setCrop(DEFAULT_COVER_CROP); }} label={e.coverEmpty} className="mt-1" />
            </div>
          )}
        </Field>
        {/* Not a <label>: it holds buttons and a player. */}
        <div className="space-y-2">
          <p className="text-sm font-medium">{e.video}</p>
          {isVideoFile(video) ? (
            <div className="space-y-3">
              <video src={videoSrc(video)} controls playsInline preload="metadata" className="aspect-video w-full max-w-md rounded-xl border border-gold/40 bg-black/85" />
              <div className="flex flex-wrap items-start gap-2">
                <VideoUploader onUploaded={setVideo} label={e.videoReplace} disabled={!pro} />
                <Button type="button" variant="outline" onClick={() => setVideo("")}
                  className="border-border text-muted-foreground hover:border-destructive/50 hover:bg-destructive/5 hover:text-destructive">
                  <X aria-hidden className="size-4" /> {e.videoRemove}
                </Button>
              </div>
            </div>
          ) : (
            <VideoUploader onUploaded={setVideo} label={e.videoUpload} disabled={!pro} />
          )}
          <p className="text-sm text-muted-foreground">{pro ? e.videoHint : e.videoPro}</p>
          {pro && (
            <details className="text-sm" open={!!video && !isVideoFile(video)}>
              <summary className="cursor-pointer text-muted-foreground hover:text-foreground">{e.videoLink}</summary>
              <Input value={isVideoFile(video) ? "" : video} onChange={(ev) => setVideo(ev.target.value)} placeholder="https://youtu.be/…" className="mt-2 h-11" aria-label={e.videoLink} />
            </details>
          )}
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border bg-card p-5">
        {/* Corporate: who pays (company vs. a fee per employee) instead of a gift fund. */}
        <label className="flex items-center gap-2">
          <input type="checkbox" name="giftEnabled" checked={giftEnabled} onChange={(ev) => setGiftEnabled(ev.target.checked)} className="size-4 accent-[var(--primary)]" />
          {type === "corporate"
            ? <span className="flex items-center gap-1.5 font-semibold"><Banknote aria-hidden className="size-4 text-primary" /> {e.corpPay}</span>
            : <span className="flex items-center gap-1.5 font-semibold"><PiggyBank aria-hidden className="size-4 text-primary" /> {e.giftEnabled}</span>}
        </label>
        {type === "corporate" && <p className="-mt-2 text-sm text-muted-foreground">{giftEnabled ? e.corpFeeTitle : e.corpPayHint}</p>}
        <div inert={!giftEnabled} className={cn("grid gap-4 sm:grid-cols-2", !giftEnabled && "opacity-50")}>
          {type === "corporate" ? (
            <Field label={e.corpFee}>
              <Input name="giftFee" type="number" inputMode="decimal" min={1} step="any" defaultValue={initial.giftFee} className="h-11" />
            </Field>
          ) : (
          <Field label={e.giftTitle}>
            <Input name="giftTitle" defaultValue={initial.giftTitle} placeholder={type === "wedding" ? e.giftTitlePlaceholderWedding : e.giftTitlePlaceholderOther} maxLength={80} className="h-11" />
          </Field>
          )}
          <Field label={e.bank}>
            <NativeSelect name="giftBank" defaultValue={initial.giftBank} className="h-11">
              {BANKS.map((b) => <option key={b} value={b}>{t.banks[b]}</option>)}
            </NativeSelect>
          </Field>
          <Field label={e.iban}><Input name="giftIban" defaultValue={initial.giftIban} placeholder="GE00TB0000000000000000" className="h-11 font-mono uppercase" /></Field>
          <Field label={e.holder}><Input name="giftHolder" defaultValue={initial.giftHolder} maxLength={120} className="h-11" /></Field>
        </div>
      </section>

      <div className="sticky bottom-3 z-10 flex items-center gap-3 rounded-full border bg-card/95 p-2 pl-5 shadow-lg backdrop-blur">
        <span role="alert" className="flex-1 text-sm text-destructive">
          {state?.error || (dirty && !pending && <span className="text-muted-foreground">● {t.common.unsaved}</span>)}
        </span>
        <Button type="submit" disabled={pending} className="h-11 rounded-full px-8">{pending ? t.common.saving : t.common.save}</Button>
      </div>
    </form>
    <GuestPreview url={inviteUrl} reloadKey={state} share={share} />
    </>
  );
}

export function DeleteEventButton({ eventId, title }: { eventId: string; title: string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <>
      <Button type="button" variant="destructive" className="h-11 rounded-full px-5" onClick={() => setOpen(true)}>
        {t.event.deleteEvent}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={t.event.deleteEvent}>
        <p className="font-medium">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t.event.deleteConfirm}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="ghost" className="h-11" onClick={() => setOpen(false)}>{t.common.cancel}</Button>
          <Button type="button" variant="destructive" disabled={pending} className="h-11 rounded-full px-5" onClick={() => start(() => deleteEventAction(eventId))}>
            {pending ? t.common.saving : t.event.deleteEvent}
          </Button>
        </div>
      </Modal>
    </>
  );
}
