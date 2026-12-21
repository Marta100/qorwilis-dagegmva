"use client";
import { useActionState, useMemo, useState, useTransition } from "react";
import { addGuestAction, deleteGuest, setGuestStatus } from "@/app/actions/events";
import type { FormState } from "@/app/actions/auth";
import { AGE_GROUPS, GUEST_STATUSES, type AgeGroup, type GuestStatus } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";
import type { GuestRow } from "@/lib/stats";
import { stamp } from "@/lib/event-utils";
import { succeeded, useToast, useUndoable } from "@/components/toast";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import { ChevronDown, Plus, Search, Trash2, X } from "lucide-react";

export const STATUS_STYLE: Record<GuestStatus, string> = {
  yes: "bg-sage-soft text-sage-ink border-sage/40",
  no: "bg-terracotta-soft text-terracotta border-terracotta/40",
  pending: "bg-amber-soft text-foreground border-gold/50",
};

export function GuestTable({ eventId, rows }: { eventId: string; rows: GuestRow[] }) {
  const { t } = useI18n();
  const toast = useToast();
  const [status, setStatus] = useState<"" | GuestStatus>("");
  const [age, setAge] = useState<"" | AgeGroup>("");
  const [q, setQ] = useState("");
  const [pending, start] = useTransition();
  const undoable = useUndoable();
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [picked, setPicked] = useState<Set<string>>(() => new Set());

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        !hidden.has(r.rsvpId) &&
        (!status || r.status === status) &&
        (!age || r.ageGroup === age) &&
        (!needle || r.name.toLowerCase().includes(needle) || r.group.toLowerCase().includes(needle)),
    );
  }, [rows, hidden, status, age, q]);

  const changeStatus = (r: GuestRow, s: string) =>
    start(async () => {
      const ok = await succeeded(setGuestStatus(eventId, r.rsvpId, s));
      toast(ok ? t.guests.statusChanged : t.common.error, ok ? "ok" : "error");
    });

  // Hidden at once, deleted on the server when the undo window closes.
  const removeMany = (list: GuestRow[]) => {
    const ids = list.map((r) => r.rsvpId);
    setHidden((h) => new Set([...h, ...ids]));
    setPicked(new Set());
    undoable({
      text: list.length === 1 ? fmt(t.guests.deletedName, { name: list[0].name }) : fmt(t.guests.deletedMany, { n: list.length }),
      commit: async () => (await Promise.all(ids.map((id) => succeeded(deleteGuest(eventId, id))))).every(Boolean),
      restore: () => setHidden((h) => new Set([...h].filter((id) => !ids.includes(id)))),
    });
  };
  const remove = (r: GuestRow) => removeMany([r]);

  const heads = useMemo(() => rows.filter((r) => r.isPrimary && !hidden.has(r.rsvpId)), [rows, hidden]);
  const pickedHeads = heads.filter((r) => picked.has(r.rsvpId));
  const togglePick = (id: string) => setPicked((p) => {
    const next = new Set(p);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
  const bulkStatus = (s: GuestStatus) =>
    start(async () => {
      const ok = (await Promise.all(pickedHeads.map((r) => succeeded(setGuestStatus(eventId, r.rsvpId, s))))).every(Boolean);
      toast(ok ? t.guests.statusChanged : t.common.error, ok ? "ok" : "error");
      if (ok) setPicked(new Set());
    });

  // Same name answered more than once: usually one guest on two devices, which inflates the paid headcount.
  const duplicates = useMemo(() => {
    const byName = new Map<string, GuestRow[]>();
    for (const r of heads) {
      const k = r.name.trim().toLowerCase();
      byName.set(k, [...(byName.get(k) ?? []), r]);
    }
    return [...byName.values()].filter((g) => g.length > 1).map((g) => [...g].sort((a, b) => b.at.localeCompare(a.at)));
  }, [heads]);

  const statusControl = (r: GuestRow) =>
    r.isPrimary ? (
      <span className="relative inline-flex">
      <select
        value={r.status}
        onChange={(e) => changeStatus(r, e.target.value)}
        aria-label={`${t.guests.colStatus}: ${r.name}`}
        className={cn("cursor-pointer appearance-none rounded-full border py-1 pl-2.5 pr-7 text-xs font-medium max-md:h-11 max-md:text-sm", STATUS_STYLE[r.status])}
      >
        {GUEST_STATUSES.map((s) => <option key={s} value={s}>{t.statuses[s]}</option>)}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2" />
      </span>
    ) : (
      // Members follow the head's answer: plain text, so it doesn't look like a control.
      <span className="text-xs text-muted-foreground">{t.statuses[r.status]}</span>
    );

  const pickBox = (r: GuestRow) => (
    <input
      type="checkbox"
      checked={picked.has(r.rsvpId)}
      onChange={() => togglePick(r.rsvpId)}
      aria-label={fmt(t.guests.selectRow, { name: r.name })}
      className="size-5 accent-[var(--primary)]"
    />
  );

  const deleteButton = (r: GuestRow) => (
    <button
      type="button"
      onClick={() => remove(r)}
      aria-label={`${t.common.delete}: ${r.name}`}
      className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-terracotta-soft hover:text-terracotta max-md:size-11"
    >
      <Trash2 aria-hidden className="size-4" />
    </button>
  );

  // Phones get one card per answer (the guest and their family) instead of the wide table.
  const families = useMemo(() => {
    const map = new Map<string, GuestRow[]>();
    for (const r of filtered) map.set(r.rsvpId, [...(map.get(r.rsvpId) ?? []), r]);
    return [...map.values()];
  }, [filtered]);

  if (rows.length === 0) return <p className="py-10 text-center text-muted-foreground">{t.guests.empty}</p>;

  return (
    <div className="space-y-3">
      {duplicates.map((g) => (
        <div key={g[0].rsvpId} role="status" className="flex flex-wrap items-center gap-3 rounded-xl border border-gold/60 bg-amber-soft p-3 text-sm">
          <div className="min-w-0 flex-1">
            <p className="font-medium">{fmt(t.guests.dupTitle, { name: g[0].name })}</p>
            <p className="text-muted-foreground">{fmt(t.guests.dupText, { n: g.length })}</p>
          </div>
          <Button type="button" variant="outline" className="h-11 rounded-full" onClick={() => removeMany(g.slice(1))}>{t.guests.dupKeep}</Button>
        </div>
      ))}
      {/* Status pills with counts: who hasn't answered is one tap away. */}
      <div role="group" aria-label={t.guests.filterStatus} className="flex flex-wrap gap-2">
        {(["", ...GUEST_STATUSES] as const).map((st) => (
          <button key={st || "all"} type="button" aria-pressed={status === st} onClick={() => setStatus(st)}
            className={cn("h-10 rounded-full border px-4 text-sm font-medium transition", status === st ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted")}>
            {st ? t.statuses[st] : t.guests.filterAll}
            <span className="ml-1.5 tabular-nums opacity-70">{rows.filter((r) => !hidden.has(r.rsvpId) && (!st || r.status === st)).length}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <span className="relative">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.guests.searchPlaceholder} className="h-11 pl-9" aria-label={t.common.search} />
        </span>
        <NativeSelect value={age} onChange={(e) => setAge(e.target.value as AgeGroup | "")} aria-label={t.guests.filterAge} className="h-11 sm:w-44">
          <option value="">{t.guests.filterAge}: {t.common.all}</option>
          {AGE_GROUPS.filter((a) => rows.some((r) => r.ageGroup === a)).map((a) => <option key={a} value={a}>{t.ageGroups[a]}</option>)}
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
                  {head.isPrimary && <label className="-m-2 flex size-11 shrink-0 items-center justify-center">{pickBox(head)}</label>}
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
            <thead className="bg-muted/60 text-left text-sm text-muted-foreground">
              <tr>
                <th className="w-10 px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={heads.length > 0 && pickedHeads.length === heads.length}
                    onChange={(e) => setPicked(e.target.checked ? new Set(heads.map((r) => r.rsvpId)) : new Set())}
                    aria-label={t.guests.selectAll}
                    className="size-5 accent-[var(--primary)]"
                  />
                </th>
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
                  <td className="px-3 py-2.5">{r.isPrimary && pickBox(r)}</td>
                  <td className="px-3 py-2.5">
                    <span className={cn("font-medium", !r.isPrimary && "pl-3 font-normal")}>
                      {!r.isPrimary && <span className="mr-1 text-muted-foreground">↳</span>}
                      {r.name}
                    </span>
                    {r.source === "host" && r.isPrimary && <span className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">{t.guests.byHost}</span>}
                  </td>
                  <td className="px-3 py-2.5 text-muted-foreground">
                    {r.isPrimary && r.group !== r.name && <span className="rounded-full bg-champagne/70 px-2 py-0.5 text-xs text-foreground">{r.group}</span>}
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
        {/* After the lists, so sticky keeps it at the bottom of the screen while scrolling the guests. */}
        {pickedHeads.length > 0 && (
          <div className="sticky bottom-4 z-30 flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-2 pl-4 text-sm shadow-lg">
            <span className="font-medium">{fmt(t.guests.selected, { n: pickedHeads.length })}</span>
            <Button type="button" variant="ghost" aria-label={t.guests.clearSelection} title={t.guests.clearSelection} className="ml-auto size-11 rounded-full p-0" onClick={() => setPicked(new Set())}>
              <X aria-hidden className="size-4" />
            </Button>
            <span className="grid w-full grid-cols-3 gap-1.5 sm:flex sm:w-auto">
              {GUEST_STATUSES.map((s) => (
                <Button key={s} type="button" variant="outline" disabled={pending} aria-label={fmt(t.guests.markAs, { status: t.statuses[s] })} className="h-11 rounded-full px-3" onClick={() => bulkStatus(s)}>
                  {t.statuses[s]}
                </Button>
              ))}
              <Button type="button" variant="outline" aria-label={t.guests.deleteSelected} className="h-11 rounded-full px-3 text-terracotta" onClick={() => removeMany(pickedHeads)}>
                <Trash2 aria-hidden className="size-4" /> {t.common.delete}
              </Button>
            </span>
          </div>
        )}
        </>
      )}
    </div>
  );
}

export function AddGuestForm({ eventId, ageGroups }: { eventId: string; ageGroups: AgeGroup[] }) {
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
      <Button type="button" className="h-11 rounded-full px-4" onClick={() => setOpen(true)}><Plus aria-hidden className="size-4" /> {t.guests.addTitle}</Button>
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
                {GUEST_STATUSES.map((s) => <option key={s} value={s}>{t.statuses[s]}</option>)}
              </NativeSelect>
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{t.guests.colAge}</span>
              <NativeSelect name="ageGroup" defaultValue="adult" className="h-10">
                {ageGroups.map((a) => <option key={a} value={a}>{t.ageGroups[a]}</option>)}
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
