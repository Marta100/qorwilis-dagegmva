"use client";
import { Banknote, ChevronDown, ImagePlus, PiggyBank, Plus, X } from "lucide-react";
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
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { FormField } from "@/components/form-field";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";
import { Field, FieldDescription, FieldError, FieldTitle } from "@/components/ui/field";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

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
  const cls = "min-w-22 flex-1 tabular-nums";
  return (
    <span role="group" aria-label={label} className={cn("flex items-center gap-1.5", className)}>
      {/* A saved value that isn't a time (old free text) is kept as is until the host picks one. */}
      {name && <Input type="hidden" name={name} value={normTime(raw) || raw} />}
      <NativeSelect value={h} onChange={(ev) => set(ev.target.value, m)} aria-label={`${label}: ${t.event.hour}`} className={cls}>
        <NativeSelectOption value="">--</NativeSelectOption>
        {HOURS.map((x) => <NativeSelectOption key={x} value={x}>{x}</NativeSelectOption>)}
      </NativeSelect>
      <span aria-hidden className="font-semibold">:</span>
      <NativeSelect value={m} disabled={!h} onChange={(ev) => set(h, ev.target.value)} aria-label={`${label}: ${t.event.minute}`} className={cls}>
        <NativeSelectOption value="">--</NativeSelectOption>
        {/* Keep an exact saved minute (e.g. 18:07) selectable. */}
        {(m && !MINUTES.includes(m) ? [...MINUTES, m].sort() : MINUTES).map((x) => <NativeSelectOption key={x} value={x}>{x}</NativeSelectOption>)}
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
    <form onSubmit={keepValues(action)} className="space-y-5">
      <Input type="hidden" name="type" value={type} />
      {/* An empty value means the chosen type was pressed again: keep it. */}
      <ToggleGroup variant="outline" value={[type]} onValueChange={([v]) => v && setType(v as EventType)} aria-label={t.event.type} className="w-full flex-wrap">
        {EVENT_TYPES.map((x) => <ToggleGroupItem key={x} value={x} className="max-sm:px-4">{EVENT_ICONS[x]} {t.eventTypes[x]}</ToggleGroupItem>)}
      </ToggleGroup>
      <FormField label={t.event.title}><Input name="title" required placeholder={t.event.titlePlaceholder[type]} className="bg-card" /></FormField>
      <FormField label={t.event.hosts}><Input name="hosts" placeholder={t.event.hostsPlaceholder[type]} className="bg-card" /></FormField>
      {/* Stacked on phones so the time selects are never squeezed by the date field. */}
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField label={t.event.date}><DateInput className="bg-card" /></FormField>
        <FormField label={t.event.time}><TimeInput defaultValue="18:00" className="bg-card" /></FormField>
      </div>
      <FormField label={t.event.locationName}><Input name="locationName" placeholder={t.event.locationPlaceholder[type]} className="bg-card" /></FormField>
      <FieldError>{state?.error}</FieldError>
      <Button type="submit" disabled={pending} size="lg" className="w-full">{pending ? t.common.loading : <><Plus aria-hidden /> {t.dash.create}</>}</Button>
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
    <form onSubmit={keepValues(action)} onChange={() => setEditedAfter(state)} className="space-y-7">
      <Input type="hidden" name="template" value={template} />
      <Input type="hidden" name="coverUrl" value={cover} />
      <Input type="hidden" name="coverCrop" value={JSON.stringify(crop)} />
      <Input type="hidden" name="videoUrl" value={video} />
      <Input type="hidden" name="timeline" value={JSON.stringify(timeline.map(({ time, title, place }) => ({ time, title, place: place || undefined })))} />

      <Card><CardContent className="space-y-6">
        {/* Read-only: not a form control, so a plain block instead of a <label>. */}
        <Field>
          <FieldTitle>{e.type}</FieldTitle>
          <Badge className="min-h-11 w-fit! border-gold/50 bg-champagne px-5 text-base text-foreground">
            {EVENT_ICONS[type]} {t.eventTypes[type]}
          </Badge>
        </Field>
        <div className="grid gap-6 sm:grid-cols-2">
          <FormField label={e.title}><Input name="title" defaultValue={initial.title} onChange={(ev) => setTitle(ev.target.value)} required maxLength={120} /></FormField>
          <FormField label={e.hosts}><Input name="hosts" defaultValue={initial.hosts} onChange={(ev) => setHosts(ev.target.value)} placeholder={e.hostsPlaceholder[type]} maxLength={120} /></FormField>
          <FormField label={e.date}><DateInput defaultValue={initial.date} /></FormField>
          <FormField label={e.time}><TimeInput defaultValue={initial.time} /></FormField>
          <FormField label={e.locationName}><Input name="locationName" defaultValue={initial.locationName} placeholder={e.locationPlaceholder[type]} maxLength={160} /></FormField>
          <FormField label={e.address}><Input name="address" defaultValue={initial.address} maxLength={200} /></FormField>
          <FormField label={e.mapUrl} className="sm:col-span-2"><Input name="mapUrl" defaultValue={initial.mapUrl} placeholder="https://maps.app.goo.gl/…" /></FormField>
          <FormField label={e.deadline}><DateInput name="rsvpDeadline" required={false} label={e.deadline} defaultValue={initial.rsvpDeadline} /></FormField>
        </div>
        <FormField label={type === "wedding" ? e.messageWedding : e.message}><Textarea name="message" defaultValue={initial.message} placeholder={e.messagePlaceholder} rows={4} maxLength={1500} /></FormField>
        {type === "wedding" && (
          <Label className="cursor-pointer items-start gap-4 rounded-xl border p-5">
            <Checkbox name="adultsOnly" defaultChecked={initial.adultsOnly} onCheckedChange={() => setEditedAfter(state)} className="mt-0.5" />
            <span className="space-y-1">
              <span className="block">{e.adultsOnly}</span>
              <span className="block text-sm font-normal text-muted-foreground">{e.adultsOnlyHint}</span>
            </span>
          </Label>
        )}
      </CardContent></Card>

      <Card><CardContent className="space-y-4">
        <h3 className="text-2xl font-semibold">{e.timeline}</h3>
        {timeline.map((item) => (
          <div key={item.key} className="grid grid-cols-[1fr_auto] gap-3 max-lg:border-b max-lg:pb-5 lg:grid-cols-[auto_1fr_1fr_auto]">
            <TimeInput name="" value={item.time} onChange={(v) => setItem(item.key, "time", v)} aria-label={e.timelineTime} className="justify-self-start" />
            <Input value={item.title} onChange={(ev) => setItem(item.key, "title", ev.target.value)} placeholder={e.timelineTitle} aria-label={e.timelineTitle} maxLength={120} className="col-span-2 lg:col-span-1" />
            <Input value={item.place ?? ""} onChange={(ev) => setItem(item.key, "place", ev.target.value)} placeholder={e.timelinePlace} aria-label={e.timelinePlace} maxLength={120} className="col-span-2 lg:col-span-1" />
            <Button type="button" variant="ghost" size="icon" onClick={() => setTimeline((tl) => tl.filter((x) => x.key !== item.key))} aria-label={`${t.common.delete}: ${item.title || item.time || e.timeline}`} className="row-start-1 text-muted-foreground hover:text-destructive [grid-column:2] lg:row-start-auto lg:[grid-column:auto]"><X aria-hidden /></Button>
          </div>
        ))}
        {timeline.length < 20 && (
          <Button type="button" variant="outline" onClick={() => setTimeline((tl) => [...tl, { key: Date.now(), time: "", title: "" }])}>
            {e.addTimeline}
          </Button>
        )}
      </CardContent></Card>

      <Card><CardContent className="space-y-6">
        <Field>
          <FieldTitle>{e.template}</FieldTitle>
          <div className={cn("grid grid-cols-2 gap-4", templates.length === 4 ? "sm:grid-cols-4" : "sm:grid-cols-3")}>
            {templates.map((x) => (
              <Button key={x} type="button" variant="ghost" onClick={() => setTemplate(x)} aria-pressed={template === x}
                className={cn("flex-col items-stretch gap-0 overflow-hidden rounded-2xl border-2 p-0", template === x ? "border-primary" : "border-transparent hover:border-gold")}>
                <div className={`tpl-${x} p-3`}>
                  <div className="tpl-frame tpl-mini flex h-36 flex-col items-center justify-center rounded-md bg-card/70">
                    <span className={cn("tpl-heading text-3xl leading-none", type === "wedding" && "wedding-names text-4xl")}>Aa</span>
                    <Ornament template={x} className="mt-2" />
                  </div>
                </div>
                <p className={cn("px-2 py-3", template === x && "font-semibold text-primary")}>{e.templates[x]}</p>
              </Button>
            ))}
          </div>
        </Field>
        {/* Live preview of the invitation header with the chosen template. */}
        <div>
          <p className="mb-2.5 font-medium">{e.livePreview}</p>
          <div className={cn(`tpl-${template}`, "rounded-2xl p-4 sm:p-6")} aria-live="polite">
            <div className="tpl-frame @container rounded-xl bg-card/85 px-6 py-12 text-center">
              <p className={cn("text-sm tpl-accent", type === "wedding" && "wedding-greeting text-base")}>{t.eventTypes[type]} · {t.invite.invited}</p>
              <p className={cn("tpl-heading mt-2 text-balance leading-tight", type === "wedding" ? "wedding-names text-5xl" : "text-[clamp(1.375rem,9cqi,2.75rem)] break-normal hyphens-none")}>
                {type === "wedding" && hosts ? <WeddingNames text={hosts} /> : title || e.title}
              </p>
              <Ornament template={template} className="my-4" />
              <p className="text-sm font-medium tpl-accent">{t.invite.when}</p>
            </div>
          </div>
        </div>
        <Field>
          <FieldTitle>{e.cover}</FieldTitle>
          {cover ? (
            <div className="space-y-3">
              {/* Same 16:10 frame and transform as the invitation hero. */}
              <CoverFramer src={cover} crop={crop} onChange={setCrop} className="max-w-2xl" />
              <div className="flex flex-wrap items-start gap-2">
                <ImageUploader onUploaded={(url) => { setCover(url); setCrop(DEFAULT_COVER_CROP); }} label={e.replaceCover} />
                <Button type="button" variant="outline" onClick={() => setCover("")}
                  className="border-border text-muted-foreground hover:border-destructive/50 hover:bg-destructive/5 hover:text-destructive">
                  <X aria-hidden /> {e.removeCover}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex aspect-[16/10] w-full max-w-2xl flex-col items-center justify-center gap-3 rounded-xl border border-gold/70 bg-champagne/60 p-6 text-center outline outline-1 -outline-offset-8 outline-gold/30">
              <ImagePlus aria-hidden className="size-14 text-gold" strokeWidth={1.5} />
              <p className="font-heading text-2xl">{e.coverEmpty}</p>
              <p className="max-w-md text-muted-foreground">{e.coverHint}</p>
              <ImageUploader onUploaded={(url) => { setCover(url); setCrop(DEFAULT_COVER_CROP); }} label={e.coverEmpty} className="mt-1" />
            </div>
          )}
        </Field>
        {/* Not a <label>: it holds buttons and a player. */}
        <Field>
          <FieldTitle>{e.video}</FieldTitle>
          {isVideoFile(video) ? (
            <div className="space-y-3">
              <video src={videoSrc(video)} controls playsInline preload="metadata" className="aspect-video w-full max-w-2xl rounded-xl border border-gold/40 bg-black/85" />
              <div className="flex flex-wrap items-start gap-2">
                <VideoUploader onUploaded={setVideo} label={e.videoReplace} disabled={!pro} />
                <Button type="button" variant="outline" onClick={() => setVideo("")}
                  className="border-border text-muted-foreground hover:border-destructive/50 hover:bg-destructive/5 hover:text-destructive">
                  <X aria-hidden /> {e.videoRemove}
                </Button>
              </div>
            </div>
          ) : (
            <VideoUploader onUploaded={setVideo} label={e.videoUpload} disabled={!pro} />
          )}
          <FieldDescription>{pro ? e.videoHint : e.videoPro}</FieldDescription>
          {pro && (
            <Collapsible defaultOpen={!!video && !isVideoFile(video)}>
              <CollapsibleTrigger render={<Button type="button" variant="ghost" size="sm" className="group -ml-3 text-muted-foreground" />}>
                {e.videoLink} <ChevronDown aria-hidden className="transition group-aria-expanded:rotate-180" />
              </CollapsibleTrigger>
              <CollapsibleContent>
              <Input value={isVideoFile(video) ? "" : video} onChange={(ev) => setVideo(ev.target.value)} placeholder="https://youtu.be/…" className="mt-2" aria-label={e.videoLink} />
              </CollapsibleContent>
            </Collapsible>
          )}
        </Field>
      </CardContent></Card>

      <Card><CardContent className="space-y-6">
        {/* Corporate: who pays (company vs. a fee per employee) instead of a gift fund. */}
        <Label className="cursor-pointer gap-4 text-xl font-semibold">
          <Switch name="giftEnabled" checked={giftEnabled} onCheckedChange={(on) => { setGiftEnabled(on); setEditedAfter(state); }} />
          {type === "corporate"
            ? <span className="flex items-center gap-2.5"><Banknote aria-hidden className="size-6 shrink-0 text-primary" /> {e.corpPay}</span>
            : <span className="flex items-center gap-2.5"><PiggyBank aria-hidden className="size-6 shrink-0 text-primary" /> {e.giftEnabled}</span>}
        </Label>
        {type === "corporate" && <p className="-mt-2 text-muted-foreground">{giftEnabled ? e.corpFeeTitle : e.corpPayHint}</p>}
        <div inert={!giftEnabled} className={cn("grid gap-6 sm:grid-cols-2", !giftEnabled && "opacity-50")}>
          {type === "corporate" ? (
            <FormField label={e.corpFee}>
              <Input name="giftFee" type="number" inputMode="decimal" min={1} step="any" defaultValue={initial.giftFee} />
            </FormField>
          ) : (
          <FormField label={e.giftTitle}>
            <Input name="giftTitle" defaultValue={initial.giftTitle} placeholder={type === "wedding" ? e.giftTitlePlaceholderWedding : e.giftTitlePlaceholderOther} maxLength={80} />
          </FormField>
          )}
          <FormField label={e.bank}>
            <NativeSelect name="giftBank" defaultValue={initial.giftBank}>
              {BANKS.map((b) => <NativeSelectOption key={b} value={b}>{t.banks[b]}</NativeSelectOption>)}
            </NativeSelect>
          </FormField>
          <FormField label={e.iban}><Input name="giftIban" defaultValue={initial.giftIban} placeholder="GE00TB0000000000000000" className="font-mono uppercase" /></FormField>
          <FormField label={e.holder}><Input name="giftHolder" defaultValue={initial.giftHolder} maxLength={120} /></FormField>
        </div>
      </CardContent></Card>

      <div className="sticky bottom-3 z-10 flex items-center gap-3 rounded-full border bg-card/95 p-2.5 pl-7 shadow-lg backdrop-blur">
        <span role="alert" className="flex-1 text-sm text-destructive">
          {state?.error || (dirty && !pending && <span className="text-muted-foreground">● {t.common.unsaved}</span>)}
        </span>
        <Button type="submit" disabled={pending} className="px-10">{pending ? t.common.saving : t.common.save}</Button>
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
      <Button type="button" variant="destructive" onClick={() => setOpen(true)}>
        {t.event.deleteEvent}
      </Button>
      <Modal open={open} onClose={() => setOpen(false)} title={t.event.deleteEvent}>
        <p className="font-medium">{title}</p>
        <p className="mt-2 text-muted-foreground">{t.event.deleteConfirm}</p>
        <div className="mt-8 flex flex-wrap justify-end gap-3">
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>{t.common.cancel}</Button>
          <Button type="button" variant="destructive" disabled={pending} onClick={() => start(() => deleteEventAction(eventId))}>
            {pending ? t.common.saving : t.event.deleteEvent}
          </Button>
        </div>
      </Modal>
    </>
  );
}
