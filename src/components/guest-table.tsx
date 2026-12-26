"use client";
import { useMemo, useState, useTransition } from "react";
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
import { keepValues, useFormAction } from "@/components/form-action";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { FormField } from "@/components/form-field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { FieldError } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { Plus, Search, Trash2, Users, X } from "lucide-react";

export const STATUS_STYLE: Record<GuestStatus, string> = {
  yes: "[&_select]:border-sage/40 [&_select]:bg-sage-soft [&_select]:text-sage-ink",
  no: "[&_select]:border-terracotta/40 [&_select]:bg-terracotta-soft [&_select]:text-terracotta",
  pending: "[&_select]:border-gold/50 [&_select]:bg-amber-soft",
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
      <NativeSelect
        size="sm"
        value={r.status}
        onChange={(e) => changeStatus(r, e.target.value)}
        aria-label={`${t.guests.colStatus}: ${r.name}`}
        className={cn("w-44 [&_select]:rounded-full [&_select]:font-medium", STATUS_STYLE[r.status])}
      >
        {GUEST_STATUSES.map((s) => <NativeSelectOption key={s} value={s}>{t.statuses[s]}</NativeSelectOption>)}
      </NativeSelect>
    ) : (
      // Members follow the head's answer: plain text, so it doesn't look like a control.
      <span className="text-sm text-muted-foreground">{t.statuses[r.status]}</span>
    );

  const pickBox = (r: GuestRow) => (
    <Checkbox
      checked={picked.has(r.rsvpId)}
      onCheckedChange={() => togglePick(r.rsvpId)}
      aria-label={fmt(t.guests.selectRow, { name: r.name })}
    />
  );

  const deleteButton = (r: GuestRow) => (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      onClick={() => remove(r)}
      aria-label={`${t.common.delete}: ${r.name}`}
      className="text-muted-foreground hover:bg-terracotta-soft hover:text-terracotta"
    >
      <Trash2 aria-hidden />
    </Button>
  );

  // Phones get one card per answer (the guest and their family) instead of the wide table.
  const families = useMemo(() => {
    const map = new Map<string, GuestRow[]>();
    for (const r of filtered) map.set(r.rsvpId, [...(map.get(r.rsvpId) ?? []), r]);
    return [...map.values()];
  }, [filtered]);

  if (rows.length === 0) return <Empty><EmptyHeader><EmptyMedia variant="icon"><Users aria-hidden /></EmptyMedia><EmptyDescription>{t.guests.empty}</EmptyDescription></EmptyHeader></Empty>;

  return (
    <div className="space-y-5">
      {duplicates.map((g) => (
        <Alert key={g[0].rsvpId} role="status" variant="warning" className="flex flex-wrap items-center gap-4">
          <div className="min-w-0 flex-1 basis-60">
            <AlertTitle>{fmt(t.guests.dupTitle, { name: g[0].name })}</AlertTitle>
            <AlertDescription>{fmt(t.guests.dupText, { n: g.length })}</AlertDescription>
          </div>
          <Button type="button" variant="outline" onClick={() => removeMany(g.slice(1))}>{t.guests.dupKeep}</Button>
        </Alert>
      ))}
      {/* Status pills with counts: who hasn't answered is one tap away. */}
      <ToggleGroup variant="outline" value={[status || "all"]} onValueChange={([v]) => v && setStatus(v === "all" ? "" : (v as GuestStatus))} aria-label={t.guests.filterStatus} className="w-full flex-wrap">
        {(["", ...GUEST_STATUSES] as const).map((st) => (
          <ToggleGroupItem key={st || "all"} value={st || "all"}>
            {st ? t.statuses[st] : t.guests.filterAll}
            <span className="tabular-nums opacity-75">{rows.filter((r) => !hidden.has(r.rsvpId) && (!st || r.status === st)).length}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div className="grid gap-3 sm:grid-cols-[1fr_16rem]">
        <InputGroup>
          <InputGroupAddon><Search aria-hidden /></InputGroupAddon>
          <InputGroupInput value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.guests.searchPlaceholder} aria-label={t.common.search} />
        </InputGroup>
        <NativeSelect value={age} onChange={(e) => setAge(e.target.value as AgeGroup | "")} aria-label={t.guests.filterAge}>
          <NativeSelectOption value="">{t.guests.filterAge}: {t.common.all}</NativeSelectOption>
          {AGE_GROUPS.filter((a) => rows.some((r) => r.ageGroup === a)).map((a) => <NativeSelectOption key={a} value={a}>{t.ageGroups[a]}</NativeSelectOption>)}
        </NativeSelect>
      </div>

      {filtered.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">{t.guests.noMatch}</p>
      ) : (
        <>
        <ul className={cn("space-y-4 lg:hidden", pending && "opacity-60")}>
          {families.map((fam) => {
            const head = fam.find((r) => r.isPrimary) ?? fam[0];
            const rest = fam.filter((r) => r !== head);
            return (
              <li key={head.rsvpId}><Card size="sm" className="shadow-none"><CardContent>
                <div className="flex items-start gap-3">
                  {head.isPrimary && pickBox(head)}
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-medium leading-snug">{head.name}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {t.ageGroups[head.ageGroup]}
                      {head.group && head.group !== head.name && <> · {head.group}</>}
                      {head.source === "host" && head.isPrimary && <> · {t.guests.byHost}</>}
                    </p>
                  </div>
                  {head.isPrimary && deleteButton(head)}
                </div>
                <div className="mt-4">{statusControl(head)}</div>
                {rest.length > 0 && (
                  <ul className="mt-4 space-y-2 border-t pt-4 text-sm">
                    {rest.map((m, i) => (
                      <li key={`${m.name}-${i}`} className="flex justify-between gap-3">
                        <span>{m.name}</span>
                        <span className="shrink-0 text-muted-foreground">{t.ageGroups[m.ageGroup]}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {head.note && <p className="mt-4 rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">{head.note}</p>}
                <p className="mt-3 text-xs text-muted-foreground">{stamp(head.at)}</p>
              </CardContent></Card></li>
            );
          })}
        </ul>
        <div className={cn("hidden overflow-hidden rounded-2xl border lg:block", pending && "opacity-60")}>
          <Table className="min-w-[60rem]">
            <TableHeader className="bg-muted/60">
              <TableRow>
                <TableHead className="w-12">
                  <Checkbox
                    checked={heads.length > 0 && pickedHeads.length === heads.length}
                    onCheckedChange={(on) => setPicked(on ? new Set(heads.map((r) => r.rsvpId)) : new Set())}
                    aria-label={t.guests.selectAll}
                  />
                </TableHead>
                <TableHead>{t.guests.colName}</TableHead>
                <TableHead>{t.guests.colGroup}</TableHead>
                <TableHead>{t.guests.colStatus}</TableHead>
                <TableHead>{t.guests.colAge}</TableHead>
                <TableHead>{t.guests.colNote}</TableHead>
                <TableHead>{t.guests.colTime}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((r, i) => (
                <TableRow key={`${r.rsvpId}-${i}-${r.name}`} data-state={picked.has(r.rsvpId) ? "selected" : undefined}>
                  <TableCell>{r.isPrimary && pickBox(r)}</TableCell>
                  <TableCell>
                    <span className={cn("font-medium", !r.isPrimary && "pl-3 font-normal")}>
                      {!r.isPrimary && <span className="mr-1 text-muted-foreground">↳</span>}
                      {r.name}
                    </span>
                    {r.source === "host" && r.isPrimary && <Badge variant="secondary" className="ml-2">{t.guests.byHost}</Badge>}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {r.isPrimary && r.group !== r.name && <Badge className="bg-champagne/70 text-foreground">{r.group}</Badge>}
                  </TableCell>
                  <TableCell>{statusControl(r)}</TableCell>
                  <TableCell className="whitespace-nowrap">{t.ageGroups[r.ageGroup]}</TableCell>
                  <TableCell className="max-w-64 text-sm text-muted-foreground">{r.note}</TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                    {stamp(r.at)}
                  </TableCell>
                  <TableCell className="text-right">
                    {r.isPrimary && deleteButton(r)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        {/* After the lists, so sticky keeps it at the bottom of the screen while scrolling the guests. */}
        {pickedHeads.length > 0 && (
          <Card className="sticky bottom-4 z-30 flex-row flex-wrap items-center gap-3 p-3 pl-6 shadow-lg">
            <span className="font-medium">{fmt(t.guests.selected, { n: pickedHeads.length })}</span>
            <Button type="button" variant="ghost" aria-label={t.guests.clearSelection} title={t.guests.clearSelection} size="icon" className="ml-auto" onClick={() => setPicked(new Set())}>
              <X aria-hidden />
            </Button>
            <span className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
              {GUEST_STATUSES.map((s) => (
                <Button key={s} type="button" variant="outline" disabled={pending} aria-label={fmt(t.guests.markAs, { status: t.statuses[s] })} onClick={() => bulkStatus(s)}>
                  {t.statuses[s]}
                </Button>
              ))}
              <Button type="button" variant="outline" aria-label={t.guests.deleteSelected} className="text-terracotta" onClick={() => removeMany(pickedHeads)}>
                <Trash2 aria-hidden /> {t.common.delete}
              </Button>
            </span>
          </Card>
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
  const [state, action, pending] = useFormAction(async (prev: FormState, formData: FormData) => {
    const res = await addGuestAction(eventId, prev, formData);
    if (res?.ok) {
      toast(t.guests.added);
      setFormKey((k) => k + 1); // clear the form for the next guest
    }
    return res;
  });

  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}><Plus aria-hidden /> {t.guests.addTitle}</Button>
      <Modal open={open} onClose={() => setOpen(false)} title={t.guests.addTitle}>
        <form key={formKey} onSubmit={keepValues(action)} className="space-y-6">
          <FormField label={t.guests.name}>
            <Input name="name" required maxLength={80} autoFocus />
          </FormField>
          <FormField label={t.guests.group}>
            <Input name="group" maxLength={80} placeholder={t.guests.groupPlaceholder} />
          </FormField>
          <div className="grid gap-6 sm:grid-cols-2">
            <FormField label={t.guests.colStatus}>
              <NativeSelect name="status" defaultValue="yes">
                {GUEST_STATUSES.map((s) => <NativeSelectOption key={s} value={s}>{t.statuses[s]}</NativeSelectOption>)}
              </NativeSelect>
            </FormField>
            <FormField label={t.guests.colAge}>
              <NativeSelect name="ageGroup" defaultValue="adult">
                {ageGroups.map((a) => <NativeSelectOption key={a} value={a}>{t.ageGroups[a]}</NativeSelectOption>)}
              </NativeSelect>
            </FormField>
          </div>
          <FormField label={t.guests.note}>
            <Input name="note" maxLength={500} />
          </FormField>
          <FieldError>{state?.error}</FieldError>
          <div className="flex flex-wrap justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>{t.common.close}</Button>
            <Button type="submit" disabled={pending}>{pending ? t.common.saving : t.guests.addButton}</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
