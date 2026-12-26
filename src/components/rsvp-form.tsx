"use client";
import { Check, Mail, PartyPopper, Pencil, X } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { loadMyRsvp, submitRsvp, type RsvpPayload } from "@/app/actions/rsvp";
import { MAX_EXTRA_GUESTS, type AgeGroup, type RsvpStatus } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { isHardNameError, validateFullName, validateMemberName, type NameError } from "@/lib/validation";
import { orElse } from "@/components/form-action";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Alert } from "@/components/ui/alert";
import { Field, FieldError, FieldLabel, FieldTitle } from "@/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

const DEVICE_KEY = "gvewvie-device-id";

let memoryId: string | null = null;

/** A random id per browser, kept in localStorage: the same device always updates its own answer. */
function deviceId() {
  let id = memoryId;
  try {
    id ??= localStorage.getItem(DEVICE_KEY);
  } catch {} // storage blocked by the browser: the id lasts until the page closes
  if (!id || !/^[a-f0-9]{32}$/.test(id)) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    id = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    try {
      localStorage.setItem(DEVICE_KEY, id);
    } catch {}
  }
  return (memoryId = id);
}

type Member = { key: number; name: string; ageGroup: AgeGroup };

/**
 * ageGroups: the choices this event offers (see ageGroupsFor). A single choice hides the age selects.
 * under6Note: weddings that allow children explain that under-6s need no seat.
 * solo: corporate invites, one employee per answer (no family members).
 */
export function RsvpForm({ eventId, closed, ageGroups, under6Note, solo }: { eventId: string; closed: boolean; ageGroups: AgeGroup[]; under6Note?: boolean; solo?: boolean }) {
  const { t } = useI18n();
  const toast = useToast();
  const r = t.rsvp;
  const [name, setName] = useState("");
  const [ageGroup, setAgeGroup] = useState<AgeGroup>("adult");
  const [status, setStatus] = useState<RsvpStatus | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState(false);
  const [softOk, setSoftOk] = useState("");
  const [serverError, setServerError] = useState("");
  const [done, setDone] = useState<RsvpStatus | null>(null);
  const [hasEarlier, setHasEarlier] = useState(false);
  const [pending, start] = useTransition();
  const askAge = ageGroups.length > 1;
  // An earlier answer may hold an older age group: keep it selectable instead of silently changing it.
  const options = (current: AgeGroup) => (ageGroups.includes(current) ? ageGroups : [...ageGroups, current]).map((a) => <NativeSelectOption key={a} value={a}>{t.ageGroups[a]}</NativeSelectOption>);

  // Load this device's earlier answer, if any.
  useEffect(() => {
    let alive = true;
    loadMyRsvp(eventId, deviceId()).then((prev) => {
      if (!alive || !prev) return;
      setName(prev.name);
      setAgeGroup(prev.ageGroup);
      // A host may mark an answer "pending"; the guest then simply answers again.
      const answered = prev.status === "pending" ? null : prev.status;
      setStatus(answered);
      setMembers(prev.members.map((m, i) => ({ key: i, ...m })));
      setNote(prev.note);
      setHasEarlier(true);
      setDone(answered);
    }).catch(() => {}); // offline: the guest gets the empty form
    return () => {
      alive = false;
    };
  }, [eventId]);

  const nameError = validateFullName(name);
  const memberErrors = members.map((m) => validateMemberName(m.name));
  const err = (e: NameError | null) => (e ? r.errors[e] : "");
  const total = 1 + (status === "no" ? 0 : members.length);

  // An unusual-looking name blocks once; sending the same names again goes through.
  const namesKey = JSON.stringify([name, ...members.map((m) => m.name)]);
  const hard = isHardNameError(nameError) || (status !== "no" && memberErrors.some(isHardNameError));
  const soft = nameError === "gibberish" || (status !== "no" && memberErrors.includes("gibberish"));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setServerError("");
    const askToCheck = !hard && soft && softOk !== namesKey;
    if (askToCheck) setSoftOk(namesKey);
    if (!status || hard || askToCheck) {
      // Bring the first problem into view: otherwise a tap on the bottom button seems to do nothing.
      const form = e.currentTarget as HTMLFormElement;
      requestAnimationFrame(() => {
        const first = form.querySelector<HTMLElement>('[aria-invalid="true"]');
        const target = nameError ? form.querySelector<HTMLElement>("#rsvp-name") : !status ? form.querySelector<HTMLElement>('[role="radio"]') : first;
        target?.focus({ preventScroll: true });
        target?.scrollIntoView({ block: "center", behavior: "smooth" });
      });
      return;
    }
    const payload: RsvpPayload = {
      deviceId: deviceId(),
      name,
      ageGroup,
      status,
      members: status === "no" ? [] : members.map(({ name, ageGroup }) => ({ name, ageGroup })),
      note,
    };
    start(async () => {
      const res = await orElse(submitRsvp(eventId, payload), null);
      if (!res) {
        setServerError(t.upload.network);
      } else if (res.ok) {
        setDone(status);
        setHasEarlier(true);
        if (res.updated) toast(r.updated);
      } else {
        setServerError(res.nameError ? r.errors[res.nameError] : r.errors[res.error]);
      }
    });
  }

  if (done) {
    const thanks = done === "yes" ? r.thanksYes : r.thanksNo;
    return (
      <div className="space-y-4 text-center">
        <div className="flex justify-center tpl-accent">{done === "yes" ? <PartyPopper aria-hidden className="size-16" strokeWidth={1.5} /> : <Mail aria-hidden className="size-16" strokeWidth={1.5} />}</div>
        <p className="font-heading text-3xl font-semibold">{thanks}</p>
        <div className="mx-auto max-w-sm rounded-2xl bg-background/70 p-6">
          <p className="font-medium">{name}</p>
          <p className="text-muted-foreground">
            {t.statuses[done]} · {fmt(r.total, { n: done === "no" ? 1 : 1 + members.length })}
          </p>
          {done !== "no" && members.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-left text-sm text-muted-foreground">
              {members.map((m) => (
                <li key={m.key}>• {m.name}{askAge && ` — ${t.ageGroups[m.ageGroup]}`}</li>
              ))}
            </ul>
          )}
        </div>
        {hasEarlier && !closed && <p className="text-sm text-muted-foreground">{r.already}</p>}
        {!closed && (
          <Button type="button" variant="outline" onClick={() => setDone(null)}>
            <Pencil aria-hidden /> {r.change}
          </Button>
        )}
      </div>
    );
  }

  if (closed) return <p className="text-center text-muted-foreground">{t.invite.closed}</p>;

  const statusBtn = (s: RsvpStatus, label: string, Icon: typeof Check, on: string) => (
    <FieldLabel
      key={s}
      className={cn(
        "relative w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 px-3 py-6 text-center text-lg transition has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/60",
        status === s ? on : "border-border bg-card hover:border-gold",
      )}
    >
      <RadioGroupItem value={s} aria-describedby={touched && !status ? "rsvp-status-error" : undefined} className="absolute right-3 top-3" />
      <Icon aria-hidden className="size-8" />
      {label}
    </FieldLabel>
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-7">
      {/* Full name */}
      <Field>
        <FieldLabel htmlFor="rsvp-name">
          {r.fullName} <span className="text-terracotta">*</span>
        </FieldLabel>
        <Input
          id="rsvp-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name && setTouched(true)}
          placeholder={r.fullNamePlaceholder}
          autoComplete="name"
          maxLength={80}
          aria-invalid={touched && !!nameError}
          aria-describedby={touched && nameError ? "rsvp-name-error" : undefined}
          className="bg-card"
        />
        {touched && nameError && (
          <FieldError id="rsvp-name-error">{err(nameError)}</FieldError>
        )}
      </Field>

      {/* Status */}
      <Field>
        <FieldTitle id="rsvp-status-label">{r.status} <span className="text-terracotta">*</span></FieldTitle>
        <RadioGroup value={status} onValueChange={(v) => setStatus(v as RsvpStatus)} aria-labelledby="rsvp-status-label" className="grid-cols-2">
          {statusBtn("yes", r.yes, Check, "border-sage bg-sage-soft text-sage-ink")}
          {statusBtn("no", r.no, X, "border-terracotta bg-terracotta-soft text-terracotta")}
        </RadioGroup>
        {touched && !status && <FieldError id="rsvp-status-error">{r.errors.required}</FieldError>}
      </Field>

      {status !== "no" && (
        <>
          {askAge && (
            <Field>
              <FieldLabel htmlFor="rsvp-age">{r.yourAge}</FieldLabel>
              <NativeSelect id="rsvp-age" value={ageGroup} onChange={(e) => setAgeGroup(e.target.value as AgeGroup)} className="[&_select]:bg-card">
                {options(ageGroup)}
              </NativeSelect>
            </Field>
          )}

          {/* Family members */}
          {!solo && <div className="space-y-4">
            {members.length > 0 && <p className="font-medium">{r.family}</p>}
            {members.map((m, i) => (
              <div key={m.key} className="rounded-2xl border bg-card p-4 sm:p-5">
                <div className="space-y-3">
                  <Input
                    value={m.name}
                    onChange={(e) => setMembers((ms) => ms.map((x) => (x.key === m.key ? { ...x, name: e.target.value } : x)))}
                    placeholder={fmt(r.memberN, { n: i + 1 })}
                    aria-label={fmt(r.memberN, { n: i + 1 })}
                    aria-invalid={touched && !!memberErrors[i]}
                    aria-describedby={touched && memberErrors[i] ? `rsvp-member-${m.key}-error` : undefined}
                    maxLength={80}
                    className="bg-card"
                  />
                  <div className="flex flex-wrap gap-3">
                  {askAge ? (
                  <NativeSelect
                    value={m.ageGroup}
                    onChange={(e) => setMembers((ms) => ms.map((x) => (x.key === m.key ? { ...x, ageGroup: e.target.value as AgeGroup } : x)))}
                    aria-label={r.yourAge}
                    className="min-w-40 flex-1"
                  >
                    {options(m.ageGroup)}
                  </NativeSelect>
                  ) : <span className="flex-1" />}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setMembers((ms) => ms.filter((x) => x.key !== m.key))}
                    aria-label={`${r.removeMember}: ${m.name || fmt(r.memberN, { n: i + 1 })}`}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    {r.removeMember}
                  </Button>
                  </div>
                </div>
                {touched && memberErrors[i] && <FieldError id={`rsvp-member-${m.key}-error`} className="mt-2">{err(memberErrors[i])}</FieldError>}
              </div>
            ))}
            {members.length < MAX_EXTRA_GUESTS ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => setMembers((ms) => [...ms, { key: Date.now(), name: "", ageGroup: "adult" }])}
                className="min-h-16 w-full rounded-2xl border-2 border-dashed border-gold/60 text-primary hover:bg-champagne/50"
              >
                {r.addMember}
              </Button>
            ) : (
              <p className="text-center text-sm text-muted-foreground">{fmt(r.maxMembers, { n: MAX_EXTRA_GUESTS })}</p>
            )}
            {under6Note && <p className="rounded-xl bg-muted px-5 py-4 text-sm text-muted-foreground">{r.under6Note}</p>}
          </div>}
        </>
      )}

      <Field>
        <FieldLabel htmlFor="rsvp-note">
          {r.note} <span className="font-normal text-muted-foreground">({t.common.optional})</span>
        </FieldLabel>
        <Textarea id="rsvp-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={r.notePlaceholder} maxLength={500} rows={3} className="bg-card" />
      </Field>

      {serverError && <Alert variant="destructive">{serverError}</Alert>}

      <Button type="submit" disabled={pending} size="lg" className="w-full shadow-md">
        {pending ? r.sending : hasEarlier ? r.update : r.submit}
        {!pending && status && status !== "no" && <span className="ml-1 opacity-80">· {fmt(r.total, { n: total })}</span>}
      </Button>
    </form>
  );
}
