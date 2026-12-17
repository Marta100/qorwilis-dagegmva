"use client";
import { useEffect, useState, useTransition } from "react";
import { loadMyRsvp, submitRsvp, type RsvpPayload } from "@/app/actions/rsvp";
import { AGE_GROUPS, MAX_EXTRA_GUESTS, type AgeGroup, type RsvpStatus } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import { validateFullName, validateMemberName, type NameError } from "@/lib/validation";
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

export function RsvpForm({ eventId, closed }: { eventId: string; closed: boolean }) {
  const { t } = useI18n();
  const toast = useToast();
  const r = t.rsvp;
  const [name, setName] = useState("");
  const [ageGroup, setAgeGroup] = useState<AgeGroup>("adult");
  const [status, setStatus] = useState<RsvpStatus | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [note, setNote] = useState("");
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState("");
  const [done, setDone] = useState<RsvpStatus | null>(null);
  const [hasEarlier, setHasEarlier] = useState(false);
  const [pending, start] = useTransition();

  // Load this device's earlier answer, if any.
  useEffect(() => {
    let alive = true;
    loadMyRsvp(eventId, deviceId()).then((prev) => {
      if (!alive || !prev) return;
      setName(prev.name);
      setAgeGroup(prev.ageGroup);
      setStatus(prev.status);
      setMembers(prev.members.map((m, i) => ({ key: i, ...m })));
      setNote(prev.note);
      setHasEarlier(true);
      setDone(prev.status);
    });
    return () => {
      alive = false;
    };
  }, [eventId]);

  const nameError = validateFullName(name);
  const memberErrors = members.map((m) => validateMemberName(m.name));
  const err = (e: NameError | null) => (e ? r.errors[e] : "");
  const total = 1 + (status === "no" ? 0 : members.length);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    setServerError("");
    if (!status || nameError || (status !== "no" && memberErrors.some(Boolean))) {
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
    const thanks = { yes: r.thanksYes, maybe: r.thanksMaybe, no: r.thanksNo }[done];
    return (
      <div className="space-y-4 text-center">
        <p className="text-4xl">{done === "yes" ? "🎉" : done === "maybe" ? "🙂" : "💌"}</p>
        <p className="font-heading text-2xl font-semibold">{thanks}</p>
        <div className="mx-auto max-w-xs rounded-2xl bg-background/70 p-4 text-sm">
          <p className="font-medium">{name}</p>
          <p className="text-muted-foreground">
            {t.statuses[done]} · {fmt(r.total, { n: done === "no" ? 1 : 1 + members.length })}
          </p>
          {done !== "no" && members.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-left text-sm text-muted-foreground">
              {members.map((m) => (
                <li key={m.key}>• {m.name} — {t.ageGroups[m.ageGroup]}</li>
              ))}
            </ul>
          )}
        </div>
        {hasEarlier && !closed && <p className="text-sm text-muted-foreground">{r.already}</p>}
        {!closed && (
          <Button type="button" variant="outline" className="h-11 rounded-full px-5" onClick={() => setDone(null)}>
            ✎ {r.change}
          </Button>
        )}
      </div>
    );
  }

  if (closed) return <p className="text-center text-muted-foreground">{t.invite.closed}</p>;

  // Native radios: arrow keys and screen readers work without extra code.
  const statusBtn = (s: RsvpStatus, label: string, icon: string, on: string) => (
    <label
      key={s}
      className={cn(
        "flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-2 px-2 py-3 text-sm font-medium transition has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/60",
        status === s ? on : "border-border bg-card hover:border-gold",
      )}
    >
      <input type="radio" name="rsvp-status" value={s} checked={status === s} onChange={() => setStatus(s)} className="sr-only" aria-describedby={touched && !status ? "rsvp-status-error" : undefined} />
      <span aria-hidden className="text-xl leading-none">{icon}</span>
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
        <div role="radiogroup" aria-labelledby="rsvp-status-label" className="grid grid-cols-3 gap-2">
          {statusBtn("yes", r.yes, "✓", "border-sage bg-sage-soft text-[color-mix(in_oklch,var(--sage),black_25%)]")}
          {statusBtn("maybe", r.maybe, "?", "border-gold bg-amber-soft")}
          {statusBtn("no", r.no, "✕", "border-terracotta bg-terracotta-soft text-terracotta")}
        </div>
        {touched && !status && <p id="rsvp-status-error" role="alert" className="text-sm text-destructive">{r.errors.required}</p>}
      </div>

      {status !== "no" && (
        <>
          <div className="space-y-1.5">
            <label htmlFor="rsvp-age" className="text-sm font-medium">{r.yourAge}</label>
            <NativeSelect id="rsvp-age" value={ageGroup} onChange={(e) => setAgeGroup(e.target.value as AgeGroup)} className="h-11 bg-card">
              {AGE_GROUPS.map((a) => <option key={a} value={a}>{t.ageGroups[a]}</option>)}
            </NativeSelect>
          </div>

          {/* Family members */}
          <div className="space-y-2">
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
                  <NativeSelect
                    value={m.ageGroup}
                    onChange={(e) => setMembers((ms) => ms.map((x) => (x.key === m.key ? { ...x, ageGroup: e.target.value as AgeGroup } : x)))}
                    aria-label={r.yourAge}
                    className="h-11 flex-1"
                  >
                    {AGE_GROUPS.map((a) => <option key={a} value={a}>{t.ageGroups[a]}</option>)}
                  </NativeSelect>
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
          </div>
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
