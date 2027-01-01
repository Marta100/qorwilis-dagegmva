"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { deleteRecordAction, saveRecordAction } from "@/app/actions/admin-records";
import { keepValues, orElse, useFormAction } from "@/components/form-action";
import { DateInput } from "@/components/date-input";
import { FormField } from "@/components/form-field";
import { useToast } from "@/components/toast";
import { ImageUploader } from "@/components/uploader";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldTitle } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import type { AdminCollection } from "@/lib/admin-schema";
import type { FormSpec } from "@/lib/admin-view";
import { fmt } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/client";

type Row = Record<string, unknown>;

/** A plain control. Controlled when `onChange` is given (inside rows), else read from the form when it is sent. */
function Control({ f, value, onChange, label }: { f: FormSpec; value: string; onChange?: (v: string) => void; label?: string }) {
  const { t } = useI18n();
  const props = {
    "aria-label": label,
    required: f.required,
    ...(onChange ? { value, onChange: (e: React.ChangeEvent<HTMLInputElement & HTMLSelectElement>) => onChange(e.target.value) } : { name: f.key, defaultValue: value }),
  };
  if (f.options)
    return (
      <NativeSelect {...props}>
        {(!f.required || !f.options.some((o) => o.value === value)) && <NativeSelectOption value="">{f.required ? t.admin.choose : t.admin.empty}</NativeSelectOption>}
        {f.options.map((o) => <NativeSelectOption key={o.value} value={o.value}>{o.label}</NativeSelectOption>)}
      </NativeSelect>
    );
  if (f.kind === "number") return <Input {...props} type="number" step={f.int ? 1 : "any"} min={f.min ?? 0} max={f.max} />;
  if (f.kind === "datetime") return <DateInput name={f.key} defaultValue={value} required={f.required} aria-label={f.label} time />;
  const type = { email: "email", password: "password", url: "url" }[f.kind as string] ?? "text";
  return <Input {...props} type={type} minLength={f.min} maxLength={f.max} autoComplete={f.kind === "password" ? "new-password" : "off"} placeholder={f.kind === "time" ? "18:00" : undefined} />;
}

function Rows({ f, initial }: { f: FormSpec; initial: Row[] }) {
  const { t } = useI18n();
  const nextKey = useRef(initial.length);
  const [rows, setRows] = useState(() => initial.map((data, key) => ({ key, data })));
  const set = (key: number, col: string, v: unknown) => setRows((all) => all.map((r) => (r.key === key ? { ...r, data: { ...r.data, [col]: v } } : r)));
  return (
    <Field>
      <FieldTitle>{f.label}</FieldTitle>
      <Input type="hidden" name={f.key} value={JSON.stringify(rows.map((r) => r.data))} readOnly />
      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.key} className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
            {f.sub!.map((s) => s.kind === "bool" ? (
              <Label key={s.key} className="cursor-pointer font-normal"><Checkbox checked={!!r.data[s.key]} onCheckedChange={(on) => set(r.key, s.key, on)} /> {s.label}</Label>
            ) : (
              <FormField key={s.key} label={s.label} className="min-w-40 flex-1"><Control f={s} value={String(r.data[s.key] ?? "")} onChange={(v) => set(r.key, s.key, v)} /></FormField>
            ))}
            <Button type="button" variant="ghost" size="icon-sm" aria-label={`${t.common.delete}: ${f.label}`} onClick={() => setRows((all) => all.filter((x) => x.key !== r.key))}><X aria-hidden /></Button>
          </div>
        ))}
      </div>
      <Button type="button" variant="outline" size="sm" className="w-fit!" onClick={() => setRows((all) => [...all, { key: nextKey.current++, data: {} }])}><Plus aria-hidden /> {t.admin.addRow}</Button>
    </Field>
  );
}

function Photos({ f, initial, many }: { f: FormSpec; initial: string[]; many: boolean }) {
  const { t } = useI18n();
  const [urls, setUrls] = useState(initial);
  return (
    <Field>
      <FieldTitle>{f.label}{f.required && " *"}</FieldTitle>
      <Input type="hidden" name={f.key} value={many ? JSON.stringify(urls) : urls[0] ?? ""} readOnly />
      {urls.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {urls.map((u) => (
            <div key={u} className="relative w-fit!">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={u} alt="" className="size-28 rounded-xl border object-cover" />
              <Button type="button" variant="secondary" size="icon-xs" className="absolute right-1 top-1 shadow" aria-label={`${t.common.delete}: ${f.label}`} onClick={() => setUrls((all) => all.filter((x) => x !== u))}><X aria-hidden /></Button>
            </div>
          ))}
        </div>
      )}
      {(!many || urls.length < (f.max ?? 12)) && <ImageUploader multiple={many} onUploaded={(u) => setUrls((all) => (many ? [...all, u] : [u]))} />}
    </Field>
  );
}

export function AdminForm({ name, id, version, specs, values }: { name: AdminCollection; id: string | null; version?: string | null; specs: FormSpec[]; values: Record<string, unknown> }) {
  const { t } = useI18n();
  const [state, action, pending] = useFormAction(saveRecordAction.bind(null, name, id));
  const error = useRef<HTMLDivElement>(null);
  useEffect(() => { if (state?.error) error.current?.scrollIntoView({ block: "center" }); }, [state]);

  const field = (f: FormSpec) => {
    const v = values[f.key];
    if (f.kind === "rows") return <div key={f.key} className="md:col-span-2"><Rows f={f} initial={(v as Row[]) ?? []} /></div>;
    if (f.kind === "image" || f.kind === "images") return <Photos key={f.key} f={f} many={f.kind === "images"} initial={((Array.isArray(v) ? v : v ? [v] : []) as string[])} />;
    if (f.kind === "bool")
      return <Label key={f.key} className="cursor-pointer gap-3 self-end rounded-xl border px-4 py-3"><Checkbox name={f.key} defaultChecked={!!v} /> {f.label}</Label>;
    if (f.kind === "refs")
      return !!f.options?.length && (
        <Field key={f.key} className="md:col-span-2">
          <FieldTitle>{f.label}</FieldTitle>
          <div className="grid max-h-60 gap-3 overflow-y-auto rounded-xl border p-4 sm:grid-cols-2">
            {f.options.map((o) => <Label key={o.value} className="cursor-pointer font-normal"><Checkbox name={f.key} value={o.value} defaultChecked={((v as string[]) ?? []).includes(o.value)} /> {o.label}</Label>)}
          </div>
        </Field>
      );
    if (f.kind === "area")
      return <FormField key={f.key} label={f.label + (f.required ? " *" : "")} className="md:col-span-2"><Textarea name={f.key} defaultValue={String(v ?? "")} required={f.required} maxLength={f.max} /></FormField>;
    const keep = f.kind === "password" && !!id;
    return <FormField key={f.key} label={f.label + (f.required && !keep ? " *" : "")} hint={keep ? t.admin.passwordKeep : undefined}><Control f={keep ? { ...f, required: false } : f} value={String(v ?? "")} /></FormField>;
  };

  return (
    <form onSubmit={keepValues(action)}>
      {version && <Input type="hidden" name="_version" value={version} readOnly />}
      <Card><CardContent className="space-y-6">
        <div className="grid items-start gap-5 md:grid-cols-2">{specs.map(field)}</div>
        {state?.error && <Alert ref={error} variant="destructive"><AlertDescription>{state.error}</AlertDescription></Alert>}
        <div className="flex flex-wrap gap-3">
          <Button disabled={pending}>{pending ? t.common.saving : t.common.save}</Button>
          <Link href={id ? `/admin/${name}/${id}` : `/admin/${name}`} className={buttonVariants({ variant: "ghost" })}>{t.common.cancel}</Link>
        </div>
      </CardContent></Card>
    </form>
  );
}

/** Asks first, saying what else goes with the record. `leave`: go back to the table afterwards (the record's own page is gone). */
export function DeleteRecord({ name, id, title, leave }: { name: AdminCollection; id: string; title: string; leave?: boolean }) {
  const { t } = useI18n();
  const a = t.admin;
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const note = a.deleteNote[name as keyof typeof a.deleteNote];
  const remove = async () => {
    setBusy(true);
    const r = await orElse(deleteRecordAction(name, id), { ok: false, error: t.common.error });
    setBusy(false);
    setOpen(false);
    if (!r.ok) return toast(r.error ?? t.common.error, "error");
    toast(t.common.removed);
    if (leave) router.replace(`/admin/${name}`);
  };
  return (
    <>
      <Button type="button" variant="destructive" size={leave ? "default" : "icon-sm"} aria-label={`${t.common.delete}: ${title}`} onClick={() => setOpen(true)}><Trash2 aria-hidden />{leave && ` ${t.common.delete}`}</Button>
      <Modal open={open} onClose={() => setOpen(false)} title={fmt(a.deleteTitle, { name: title })}>
        <p>{note} <b>{a.deleteForever}</b></p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button type="button" variant="destructive" disabled={busy} onClick={remove}>{t.common.delete}</Button>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)}>{t.common.cancel}</Button>
        </div>
      </Modal>
    </>
  );
}
