"use client";
import { useState, useTransition } from "react";
import { saveVendorProfile, type VendorInput } from "@/app/actions/vendor";
import { CITIES, pick } from "@/lib/config";
import { useI18n } from "@/lib/i18n/client";
import type { CategoryDTO } from "@/lib/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { Uploader } from "@/components/uploader";

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`block space-y-1.5 ${wide ? "sm:col-span-2" : ""}`}>
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

export function VendorForm({ initial, categories }: { initial: VendorInput; categories: CategoryDTO[] }) {
  const { t, locale } = useI18n();
  const [d, setD] = useState<VendorInput>(initial);
  const [msg, setMsg] = useState<{ ok?: boolean; error?: string }>();
  const [pending, start] = useTransition();
  const set = <K extends keyof VendorInput>(k: K, v: VendorInput[K]) => setD((p) => ({ ...p, [k]: v }));
  const text = (k: "name" | "phone" | "whatsapp" | "viber" | "address" | "mapUrl") => ({
    value: d[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(k, e.target.value),
  });

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => setMsg(await saveVendorProfile(d)));
      }}
    >
      <div className="grid gap-4 rounded-xl border bg-card p-5 sm:grid-cols-2">
        <Field label={t.vendorPanel.name} wide>
          <Input {...text("name")} required maxLength={100} />
        </Field>
        <Field label={t.vendorPanel.category}>
          <NativeSelect value={d.category} onChange={(e) => set("category", e.target.value)} required>
            <option value="">—</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.icon} {pick(c.name, locale)}</option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t.vendorPanel.city}>
          <NativeSelect value={d.city} onChange={(e) => set("city", e.target.value)} required>
            <option value="">—</option>
            {CITIES.map((c) => (
              <option key={c.id} value={c.id}>{pick(c.name, locale)}</option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t.vendorPanel.priceFrom}>
          <Input type="number" min={0} value={d.priceFrom} onChange={(e) => set("priceFrom", e.target.value === "" ? "" : Number(e.target.value))} />
        </Field>
        <Field label={t.vendorPanel.capacity}>
          <Input type="number" min={0} value={d.capacity} onChange={(e) => set("capacity", e.target.value === "" ? "" : Number(e.target.value))} />
        </Field>
        <Field label={t.vendorPanel.phone}>
          <Input {...text("phone")} type="tel" placeholder={t.vendorPanel.phonePlaceholder} />
        </Field>
        <Field label={t.vendorPanel.whatsapp}>
          <Input {...text("whatsapp")} type="tel" placeholder={t.vendorPanel.phonePlaceholder} />
        </Field>
        <Field label={t.vendorPanel.viber}>
          <Input {...text("viber")} type="tel" placeholder={t.vendorPanel.phonePlaceholder} />
        </Field>
        <Field label={t.vendorPanel.address}>
          <Input {...text("address")} maxLength={200} />
        </Field>
        <Field label={t.vendorPanel.mapUrl} wide>
          <Input {...text("mapUrl")} placeholder="https://maps.app.goo.gl/…" />
        </Field>
      </div>

      <div className="space-y-4 rounded-xl border bg-card p-5">
        <Field label={t.vendorPanel.descKa}>
          <Textarea value={d.descKa} onChange={(e) => set("descKa", e.target.value)} required rows={5} maxLength={5000} />
        </Field>
        <Field label={t.vendorPanel.descEn}>
          <Textarea value={d.descEn} onChange={(e) => set("descEn", e.target.value)} rows={4} maxLength={5000} />
        </Field>
        <Field label={t.vendorPanel.descRu}>
          <Textarea value={d.descRu} onChange={(e) => set("descRu", e.target.value)} rows={4} maxLength={5000} />
        </Field>
      </div>

      <div className="space-y-3 rounded-xl border bg-card p-5">
        <p className="text-sm font-medium">{t.vendorPanel.photos} ({d.photos.length}/12)</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {d.photos.map((p) => (
            <div key={p} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p} alt="" className="aspect-square w-full rounded-lg object-cover" />
              <button
                type="button"
                onClick={() => set("photos", d.photos.filter((x) => x !== p))}
                className="absolute right-1 top-1 rounded-full bg-background/90 px-2 text-sm"
                aria-label={t.common.delete}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
        {d.photos.length < 12 && <Uploader kind="image" onUploaded={(url) => set("photos", [...d.photos, url])} />}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" className="h-10 px-6" disabled={pending}>
          {pending ? t.common.loading : t.vendorPanel.submit}
        </Button>
        {msg?.ok && !pending && <span className="text-sm text-green-700">✓ {t.common.saved}</span>}
        {msg?.error && <span className="text-sm text-destructive">{msg.error}</span>}
      </div>
      <p className="text-xs text-muted-foreground">{t.vendorPanel.editNote}</p>
    </form>
  );
}
