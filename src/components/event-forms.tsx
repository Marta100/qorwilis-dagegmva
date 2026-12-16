"use client";
import { startTransition, useActionState, useEffect, useState, useTransition } from "react";
import { createEventAction, deleteEventAction, saveEventDetails } from "@/app/actions/events";
import { BANKS, EVENT_ICONS, EVENT_TYPES, TEMPLATES, type BankId, type EventType, type TemplateId } from "@/lib/config";
import { useI18n } from "@/lib/i18n/client";
import type { TimelineItem } from "@/lib/data/types";
import { useToast } from "@/components/toast";
import { ImageUploader } from "@/components/uploader";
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
function keepValues(action: (fd: FormData) => void) {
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
            className={cn("rounded-full border px-3 py-1.5 text-xs transition", type === x ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-gold")}
          >
            {EVENT_ICONS[x]} {t.eventTypes[x]}
          </button>
        ))}
      </div>
      <Input name="title" required placeholder={t.event.titlePlaceholder} aria-label={t.event.title} className="h-10 bg-card" />
      <Input name="hosts" placeholder={t.event.hostsPlaceholder} aria-label={t.event.hosts} className="h-10 bg-card" />
      <div className="grid grid-cols-[1fr_7rem] gap-2">
        <Input name="date" type="date" required aria-label={t.event.date} className="h-10 bg-card" />
        <Input name="time" type="time" defaultValue="18:00" aria-label={t.event.time} className="h-10 bg-card" />
      </div>
      <Input name="locationName" placeholder={t.event.locationPlaceholder} aria-label={t.event.locationName} className="h-10 bg-card" />
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" disabled={pending} className="h-10 w-full rounded-full">{pending ? t.common.loading : `＋ ${t.dash.create}`}</Button>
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
  videoUrl: string;
  rsvpDeadline: string;
  timeline: TimelineItem[];
  giftEnabled: boolean;
  giftTitle: string;
  giftBank: BankId;
  giftIban: string;
  giftHolder: string;
};

export function EventDetailsForm({ eventId, initial, pro }: { eventId: string; initial: EventFormValues; pro: boolean }) {
  const { t } = useI18n();
  const toast = useToast();
  const e = t.event;
  const [state, action, pending] = useActionState(saveEventDetails.bind(null, eventId), undefined);
  const [type, setType] = useState(initial.type);
  const [template, setTemplate] = useState(initial.template);
  const [cover, setCover] = useState(initial.coverUrl);
  const [timeline, setTimeline] = useState<(TimelineItem & { key: number })[]>(initial.timeline.map((x, i) => ({ ...x, key: i })));
  const [giftEnabled, setGiftEnabled] = useState(initial.giftEnabled);

  useEffect(() => {
    if (state?.ok) toast(t.common.saved);
  }, [state, toast, t.common.saved]);

  const setItem = (key: number, k: keyof TimelineItem, v: string) => setTimeline((tl) => tl.map((x) => (x.key === key ? { ...x, [k]: v } : x)));

  return (
    <form onSubmit={keepValues(action)} className="space-y-6">
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="template" value={template} />
      <input type="hidden" name="coverUrl" value={cover} />
      <input type="hidden" name="timeline" value={JSON.stringify(timeline.map(({ time, title, place }) => ({ time, title, place: place || undefined })))} />

      <section className="space-y-4 rounded-2xl border bg-card p-5">
        <Field label={e.type}>
          <div className="flex flex-wrap gap-1.5">
            {EVENT_TYPES.map((x) => (
              <button key={x} type="button" onClick={() => setType(x)} aria-pressed={type === x}
                className={cn("rounded-full border px-3 py-1.5 text-sm transition", type === x ? "border-primary bg-primary text-primary-foreground" : "hover:border-gold")}>
                {EVENT_ICONS[x]} {t.eventTypes[x]}
              </button>
            ))}
          </div>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={e.title}><Input name="title" defaultValue={initial.title} required maxLength={120} className="h-10" /></Field>
          <Field label={e.hosts}><Input name="hosts" defaultValue={initial.hosts} placeholder={e.hostsPlaceholder} maxLength={120} className="h-10" /></Field>
          <Field label={e.date}><Input name="date" type="date" defaultValue={initial.date} required className="h-10" /></Field>
          <Field label={e.time}><Input name="time" type="time" defaultValue={initial.time} className="h-10" /></Field>
          <Field label={e.locationName}><Input name="locationName" defaultValue={initial.locationName} placeholder={e.locationPlaceholder} maxLength={160} className="h-10" /></Field>
          <Field label={e.address}><Input name="address" defaultValue={initial.address} maxLength={200} className="h-10" /></Field>
          <Field label={e.mapUrl} className="sm:col-span-2"><Input name="mapUrl" defaultValue={initial.mapUrl} placeholder="https://maps.app.goo.gl/…" className="h-10" /></Field>
          <Field label={e.deadline}><Input name="rsvpDeadline" type="date" defaultValue={initial.rsvpDeadline} className="h-10" /></Field>
        </div>
        <Field label={e.message}><Textarea name="message" defaultValue={initial.message} placeholder={e.messagePlaceholder} rows={4} maxLength={1500} /></Field>
      </section>

      <section className="space-y-3 rounded-2xl border bg-card p-5">
        <h3 className="font-semibold">{e.timeline}</h3>
        {timeline.map((item) => (
          <div key={item.key} className="grid grid-cols-[6rem_1fr_auto] gap-2 sm:grid-cols-[6rem_1fr_1fr_auto]">
            <Input type="time" value={item.time} onChange={(ev) => setItem(item.key, "time", ev.target.value)} aria-label={e.timelineTime} className="h-10" />
            <Input value={item.title} onChange={(ev) => setItem(item.key, "title", ev.target.value)} placeholder={e.timelineTitle} aria-label={e.timelineTitle} maxLength={120} className="h-10" />
            <Input value={item.place ?? ""} onChange={(ev) => setItem(item.key, "place", ev.target.value)} placeholder={e.timelinePlace} aria-label={e.timelinePlace} maxLength={120} className="col-span-2 h-10 sm:col-span-1" />
            <button type="button" onClick={() => setTimeline((tl) => tl.filter((x) => x.key !== item.key))} aria-label={t.common.delete} className="row-start-1 rounded-lg px-2 text-muted-foreground hover:text-destructive sm:row-start-auto [grid-column:3] sm:[grid-column:auto]">✕</button>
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
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TEMPLATES.map((x) => (
              <button key={x} type="button" onClick={() => setTemplate(x)} aria-pressed={template === x}
                className={cn("overflow-hidden rounded-xl border-2 text-sm transition", template === x ? "border-primary" : "border-transparent hover:border-gold")}>
                <div className={`tpl-${x} flex h-16 items-center justify-center`}>
                  <span className="tpl-frame rounded-md bg-card/70 px-3 py-1 font-heading">Aa</span>
                </div>
                <p className="py-1.5">{e.templates[x]}</p>
              </button>
            ))}
          </div>
        </Field>
        <Field label={e.cover}>
          <div className="flex flex-wrap items-center gap-3">
            {cover && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cover} alt="" className="h-20 w-32 rounded-lg object-cover" />
            )}
            <ImageUploader onUploaded={setCover} />
            {cover && <Button type="button" variant="ghost" onClick={() => setCover("")}>{e.removeCover}</Button>}
          </div>
        </Field>
        <Field label={e.video} hint={pro ? undefined : e.videoPro}>
          <Input name="videoUrl" defaultValue={initial.videoUrl} placeholder="https://youtu.be/…" disabled={!pro} className="h-10" />
        </Field>
      </section>

      <section className="space-y-4 rounded-2xl border bg-card p-5">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="giftEnabled" checked={giftEnabled} onChange={(ev) => setGiftEnabled(ev.target.checked)} className="size-4 accent-[var(--primary)]" />
          <span className="font-semibold">🏺 {e.giftEnabled}</span>
        </label>
        <div className={cn("grid gap-4 sm:grid-cols-2", !giftEnabled && "opacity-50")}>
          <Field label={e.giftTitle}>
            <Input name="giftTitle" defaultValue={initial.giftTitle} placeholder={type === "wedding" ? e.giftTitlePlaceholderWedding : e.giftTitlePlaceholderOther} maxLength={80} className="h-10" />
          </Field>
          <Field label={e.bank}>
            <NativeSelect name="giftBank" defaultValue={initial.giftBank} className="h-10">
              {BANKS.map((b) => <option key={b} value={b}>{t.banks[b]}</option>)}
            </NativeSelect>
          </Field>
          <Field label={e.iban}><Input name="giftIban" defaultValue={initial.giftIban} placeholder="GE00TB0000000000000000" className="h-10 font-mono uppercase" /></Field>
          <Field label={e.holder}><Input name="giftHolder" defaultValue={initial.giftHolder} maxLength={120} className="h-10" /></Field>
        </div>
      </section>

      <div className="sticky bottom-3 z-10 flex items-center gap-3 rounded-full border bg-card/95 p-2 pl-5 shadow-lg backdrop-blur">
        <span className="flex-1 text-sm text-destructive">{state?.error}</span>
        <Button type="submit" disabled={pending} className="h-10 rounded-full px-8">{pending ? t.common.saving : t.common.save}</Button>
      </div>
    </form>
  );
}

export function DeleteEventButton({ eventId }: { eventId: string }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  return (
    <Button
      type="button"
      variant="destructive"
      disabled={pending}
      className="rounded-full"
      onClick={() => confirm(t.event.deleteConfirm) && start(() => deleteEventAction(eventId))}
    >
      {t.event.deleteEvent}
    </Button>
  );
}
