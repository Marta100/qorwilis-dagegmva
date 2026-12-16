"use client";
import { useActionState, useMemo, useState, useTransition } from "react";
import { addGuestAction, deleteGuest, setGuestStatus } from "@/app/actions/events";
import type { FormState } from "@/app/actions/auth";
import { AGE_GROUPS, RSVP_STATUSES, type AgeGroup, type RsvpStatus } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import type { GuestRow } from "@/lib/stats";
import { useToast } from "@/components/toast";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";

/** "02.12.2026 20:55" in Tbilisi time. Numeric on purpose: same output on server and in every browser. */
function stamp(iso: string) {
  return new Date(iso)
    .toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Tbilisi" })
    .replace(/\//g, ".")
    .replace(",", "");
}

export const STATUS_STYLE: Record<RsvpStatus, string> = {
  yes: "bg-sage-soft text-[color-mix(in_oklch,var(--sage),black_25%)] border-sage/40",
  maybe: "bg-amber-soft text-primary border-gold/50",
  no: "bg-terracotta-soft text-terracotta border-terracotta/40",
};

export function GuestTable({ eventId, rows }: { eventId: string; rows: GuestRow[] }) {
  const { t } = useI18n();
  const toast = useToast();
  const [status, setStatus] = useState<"" | RsvpStatus>("");
  const [age, setAge] = useState<"" | AgeGroup>("");
  const [q, setQ] = useState("");
  const [pending, start] = useTransition();

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!status || r.status === status) &&
        (!age || r.ageGroup === age) &&
        (!needle || r.name.toLowerCase().includes(needle) || r.group.toLowerCase().includes(needle)),
    );
  }, [rows, status, age, q]);

  const familySize = (rsvpId: string) => rows.filter((r) => r.rsvpId === rsvpId).length;

  const changeStatus = (r: GuestRow, s: string) =>
    start(async () => {
      await setGuestStatus(eventId, r.rsvpId, s);
      toast(t.guests.statusChanged);
    });

  const remove = (r: GuestRow) => {
    const n = familySize(r.rsvpId);
    if (!confirm(n > 1 ? fmt(t.guests.deleteFamily, { n }) : t.common.confirmDelete)) return;
    start(async () => {
      await deleteGuest(eventId, r.rsvpId);
      toast(t.guests.deleted);
    });
  };

  const statusControl = (r: GuestRow) =>
    r.isPrimary ? (
      <select
        value={r.status}
        onChange={(e) => changeStatus(r, e.target.value)}
        aria-label={`${t.guests.colStatus}: ${r.name}`}
        className={cn("cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium outline-none max-md:h-10 max-md:text-sm", STATUS_STYLE[r.status])}
      >
        {RSVP_STATUSES.map((s) => <option key={s} value={s}>{t.statuses[s]}</option>)}
      </select>
    ) : (
      <span className={cn("inline-block rounded-full border px-2.5 py-1 text-xs font-medium", STATUS_STYLE[r.status])}>{t.statuses[r.status]}</span>
    );

  const deleteButton = (r: GuestRow) => (
    <button
      type="button"
      onClick={() => remove(r)}
      aria-label={`${t.common.delete}: ${r.name}`}
      className="rounded-lg px-2 py-1 text-muted-foreground hover:bg-terracotta-soft hover:text-terracotta max-md:size-10"
    >
      🗑
    </button>
  );

  // Phones get one card per answer (the guest and their family) instead of the wide table.
  const families = useMemo(() => {
    const map = new Map<string, GuestRow[]>();
    for (const r of filtered) map.set(r.rsvpId, [...(map.get(r.rsvpId) ?? []), r]);
    return [...map.values()];
  }, [filtered]);

  if (rows.length === 0) return <p className="py-10 text-center text-muted-foreground">💌 {t.guests.empty}</p>;

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`🔍 ${t.guests.searchPlaceholder}`} className="h-10" aria-label={t.common.search} />
        <NativeSelect value={status} onChange={(e) => setStatus(e.target.value as RsvpStatus | "")} aria-label={t.guests.filterStatus} className="h-10 sm:w-40">
          <option value="">{t.guests.filterStatus}: {t.common.all}</option>
          {RSVP_STATUSES.map((s) => <option key={s} value={s}>{t.statuses[s]}</option>)}
        </NativeSelect>
        <NativeSelect value={age} onChange={(e) => setAge(e.target.value as AgeGroup | "")} aria-label={t.guests.filterAge} className="h-10 sm:w-44">
          <option value="">{t.guests.filterAge}: {t.common.all}</option>
          {AGE_GROUPS.map((a) => <option key={a} value={a}>{t.ageGroups[a]}</option>)}
        </NativeSelect>
      </div>

      {filtered.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">{t.guests.noMatch}</p>
      ) : (
        <>
        <ul className={cn("space-y-2 md:hidden", pending && "opacity-60")}>
          {families.map((fam) => {
            const head = fam.find((r) => r.isPrimary) ?? fam[0];
            const rest = fam.filter((r) => r !== head);
            return (
              <li key={head.rsvpId} className="rounded-xl border bg-card p-3">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{head.name}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {t.ageGroups[head.ageGroup]}
                      {head.group && head.group !== head.name && <> · {head.group}</>}
                      {head.source === "host" && head.isPrimary && <> · {t.guests.byHost}</>}
                    </p>
                  </div>
                  {head.isPrimary && deleteButton(head)}
                </div>
                <div className="mt-2">{statusControl(head)}</div>
                {rest.length > 0 && (
                  <ul className="mt-3 space-y-1 border-t pt-2 text-sm">
                    {rest.map((m, i) => (
                      <li key={`${m.name}-${i}`} className="flex justify-between gap-3">
                        <span>{m.name}</span>
                        <span className="shrink-0 text-muted-foreground">{t.ageGroups[m.ageGroup]}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {head.note && <p className="mt-2 rounded-lg bg-muted/50 p-2 text-sm text-muted-foreground">{head.note}</p>}
                <p className="mt-2 text-xs text-muted-foreground">{stamp(head.at)}</p>
              </li>
            );
          })}
        </ul>
        <div className={cn("hidden overflow-x-auto rounded-xl border md:block", pending && "opacity-60")}>
          <table className="w-full min-w-[52rem] text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2.5 font-medium">{t.guests.colName}</th>
                <th className="px-3 py-2.5 font-medium">{t.guests.colGroup}</th>
                <th className="px-3 py-2.5 font-medium">{t.guests.colStatus}</th>
                <th className="px-3 py-2.5 font-medium">{t.guests.colAge}</th>
                <th className="px-3 py-2.5 font-medium">{t.guests.colNote}</th>
                <th className="px-3 py-2.5 font-medium">{t.guests.colTime}</th>
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((r, i) => (
                <tr key={`${r.rsvpId}-${i}-${r.name}`} className="align-top hover:bg-muted/30">
                  <td className="px-3 py-2.5">
                    <span className={cn("font-medium", !r.isPrimary && "pl-3 font-normal")}>
                      {!r.isPrimary && <span className="mr-1 text-muted-foreground">↳</span>}
                      {r.name}
                    </span>
                    {r.source === "host" && r.isPrimary && <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{t.guests.byHost}</span>}
                  </td>
                  <td className="px-3 py-2.5 text-muted-foreground">
                    <span className="rounded-full bg-champagne/70 px-2 py-0.5 text-xs text-foreground">{r.group}</span>
                  </td>
                  <td className="px-3 py-2.5">{statusControl(r)}</td>
                  <td className="whitespace-nowrap px-3 py-2.5">{t.ageGroups[r.ageGroup]}</td>
                  <td className="max-w-56 px-3 py-2.5 text-muted-foreground">{r.note}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-xs text-muted-foreground">
                    {stamp(r.at)}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {r.isPrimary && deleteButton(r)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}

export function AddGuestForm({ eventId }: { eventId: string }) {
  const { t } = useI18n();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [state, action, pending] = useActionState(async (prev: FormState, formData: FormData) => {
    const res = await addGuestAction(eventId, prev, formData);
    if (res?.ok) {
      toast(t.guests.added);
      setFormKey((k) => k + 1); // clear the form for the next guest
    }
    return res;
  }, undefined);

  return (
    <>
      <Button type="button" className="h-9 rounded-full" onClick={() => setOpen(true)}>＋ {t.guests.addTitle}</Button>
      <Modal open={open} onClose={() => setOpen(false)} title={t.guests.addTitle}>
        <form key={formKey} action={action} className="space-y-3">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">{t.guests.name}</span>
            <Input name="name" required maxLength={80} autoFocus className="h-10" />
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">{t.guests.group}</span>
            <Input name="group" maxLength={80} placeholder={t.guests.groupPlaceholder} className="h-10" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{t.guests.colStatus}</span>
              <NativeSelect name="status" defaultValue="yes" className="h-10">
                {RSVP_STATUSES.map((s) => <option key={s} value={s}>{t.statuses[s]}</option>)}
              </NativeSelect>
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{t.guests.colAge}</span>
              <NativeSelect name="ageGroup" defaultValue="adult" className="h-10">
                {AGE_GROUPS.map((a) => <option key={a} value={a}>{t.ageGroups[a]}</option>)}
              </NativeSelect>
            </label>
          </div>
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">{t.guests.note}</span>
            <Input name="note" maxLength={500} className="h-10" />
          </label>
          {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>{t.common.close}</Button>
            <Button type="submit" disabled={pending} className="rounded-full px-6">{pending ? t.common.saving : t.guests.addButton}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
