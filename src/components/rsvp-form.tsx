"use client";
import { Check, Mail, PartyPopper, Pencil, X } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { loadMyRsvp, submitRsvp, type RsvpPayload } from "@/app/actions/rsvp";
import { MAX_EXTRA_GUESTS, type AgeGroup, type RsvpStatus } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { isHardNameError, validateFullName, validateMemberName, type NameError } from "@/lib/validation";
import { useToast } from "@/components/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";

const DEVICE_KEY = "gvewvie-device-id";

/** A random id per browser, kept in localStorage: the same device always updates its own answer. */
function deviceId() {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id || !/^[a-f0-9]{32}$/.test(id)) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    id = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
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
  const options = (current: AgeGroup) => (ageGroups.includes(current) ? ageGroups : [...ageGroups, current]).map((a) => <option key={a} value={a}>{t.ageGroups[a]}</option>);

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
    });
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
        const first = form.querySelector<HTMLElement>('[aria-invalid="true"], input[name="rsvp-status"]:not(:checked)');
        const target = nameError ? form.querySelector<HTMLElement>("#rsvp-name") : !status ? form.querySelector<HTMLElement>('input[name="rsvp-status"]') : first;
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
      const res = await submitRsvp(eventId, payload);
      if (res.ok) {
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
        <div className="flex justify-center tpl-accent">{done === "yes" ? <PartyPopper aria-hidden className="size-10" strokeWidth={1.5} /> : <Mail aria-hidden className="size-10" strokeWidth={1.5} />}</div>
        <p className="font-heading text-2xl font-semibold">{thanks}</p>
        <div className="mx-auto max-w-xs rounded-2xl bg-background/70 p-4 text-sm">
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
          <Button type="button" variant="outline" className="h-11 rounded-full px-5" onClick={() => setDone(null)}>
            <Pencil aria-hidden className="size-4" /> {r.change}
          </Button>
        )}
      </div>
    );
  }

  if (closed) return <p className="text-center text-muted-foreground">{t.invite.closed}</p>;

  // Native radios: arrow keys and screen readers work without extra code.
  const statusBtn = (s: RsvpStatus, label: string, Icon: typeof Check, on: string) => (
    <label
      key={s}
      className={cn(
        "flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 px-2 py-3 text-sm font-medium transition has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/60",
        status === s ? on : "border-border bg-card hover:border-gold",
      )}
    >
      <input type="radio" name="rsvp-status" value={s} checked={status === s} onChange={() => setStatus(s)} className="sr-only" aria-describedby={touched && !status ? "rsvp-status-error" : undefined} />
      <Icon aria-hidden className="size-6" />
      {label}
    </label>
  );

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {/* Full name */}
      <div className="space-y-1.5">
        <label htmlFor="rsvp-name" className="text-sm font-medium">
          {r.fullName} <span className="text-terracotta">*</span>
        </label>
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
          className="h-11 bg-card text-base"
        />
        {touched && nameError && (
          <p id="rsvp-name-error" role="alert" className="text-sm text-destructive">{err(nameError)}</p>
        )}
      </div>

      {/* Status */}
      <div className="space-y-1.5">
        <p id="rsvp-status-label" className="text-sm font-medium">{r.status} <span className="text-terracotta">*</span></p>
        <div role="radiogroup" aria-labelledby="rsvp-status-label" className="grid grid-cols-2 gap-2">
          {statusBtn("yes", r.yes, Check, "border-sage bg-sage-soft text-sage-ink")}
          {statusBtn("no", r.no, X, "border-terracotta bg-terracotta-soft text-terracotta")}
        </div>
        {touched && !status && <p id="rsvp-status-error" role="alert" className="text-sm text-destructive">{r.errors.required}</p>}
      </div>

      {status !== "no" && (
        <>
          {askAge && (
            <div className="space-y-1.5">
              <label htmlFor="rsvp-age" className="text-sm font-medium">{r.yourAge}</label>
              <NativeSelect id="rsvp-age" value={ageGroup} onChange={(e) => setAgeGroup(e.target.value as AgeGroup)} className="h-11 bg-card">
                {options(ageGroup)}
              </NativeSelect>
            </div>
          )}

          {/* Family members */}
          {!solo && <div className="space-y-2">
            {members.length > 0 && <p className="text-sm font-medium">{r.family}</p>}
            {members.map((m, i) => (
              <div key={m.key} className="rounded-2xl border bg-card p-3">
                <div className="space-y-2">
                  <Input
                    value={m.name}
                    onChange={(e) => setMembers((ms) => ms.map((x) => (x.key === m.key ? { ...x, name: e.target.value } : x)))}
                    placeholder={fmt(r.memberN, { n: i + 1 })}
                    aria-label={fmt(r.memberN, { n: i + 1 })}
                    aria-invalid={touched && !!memberErrors[i]}
                    aria-describedby={touched && memberErrors[i] ? `rsvp-member-${m.key}-error` : undefined}
                    maxLength={80}
                    className="h-11 w-full bg-card text-base"
                  />
                  <div className="flex gap-2">
                  {askAge ? (
                  <NativeSelect
                    value={m.ageGroup}
                    onChange={(e) => setMembers((ms) => ms.map((x) => (x.key === m.key ? { ...x, ageGroup: e.target.value as AgeGroup } : x)))}
                    aria-label={r.yourAge}
                    className="h-11 flex-1"
                  >
                    {options(m.ageGroup)}
                  </NativeSelect>
                  ) : <span className="flex-1" />}
                  <button
                    type="button"
                    onClick={() => setMembers((ms) => ms.filter((x) => x.key !== m.key))}
                    aria-label={`${r.removeMember}: ${m.name || fmt(r.memberN, { n: i + 1 })}`}
                    className="h-11 shrink-0 rounded-lg border px-4 text-sm text-muted-foreground hover:bg-muted hover:text-destructive"
                  >
                    {r.removeMember}
                  </button>
                  </div>
                </div>
                {touched && memberErrors[i] && <p id={`rsvp-member-${m.key}-error`} role="alert" className="mt-1 text-sm text-destructive">{err(memberErrors[i])}</p>}
              </div>
            ))}
            {members.length < MAX_EXTRA_GUESTS ? (
              <button
                type="button"
                onClick={() => setMembers((ms) => [...ms, { key: Date.now(), name: "", ageGroup: "adult" }])}
                className="w-full rounded-2xl border-2 border-dashed border-gold/60 py-3 text-sm font-medium text-primary transition hover:bg-champagne/50"
              >
                {r.addMember}
              </button>
            ) : (
              <p className="text-center text-xs text-muted-foreground">{fmt(r.maxMembers, { n: MAX_EXTRA_GUESTS })}</p>
            )}
            {under6Note && <p className="rounded-xl bg-muted px-3 py-2 text-sm text-muted-foreground">{r.under6Note}</p>}
          </div>}
        </>
      )}

      <div className="space-y-1.5">
        <label htmlFor="rsvp-note" className="text-sm font-medium">
          {r.note} <span className="font-normal text-muted-foreground">({t.common.optional})</span>
        </label>
        <Textarea id="rsvp-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder={r.notePlaceholder} maxLength={500} rows={3} className="bg-card" />
      </div>

      {serverError && <p role="alert" className="rounded-xl bg-terracotta-soft p-3 text-sm text-terracotta">{serverError}</p>}

      <Button type="submit" disabled={pending} className="h-12 w-full rounded-full text-base shadow-md">
        {pending ? r.sending : hasEarlier ? r.update : r.submit}
        {!pending && status && status !== "no" && <span className="ml-1 opacity-80">· {fmt(r.total, { n: total })}</span>}
      </Button>
    </form>
  );
}
