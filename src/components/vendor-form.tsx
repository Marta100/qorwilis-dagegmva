"use client";
import { X } from "lucide-react";
import { useState, useTransition } from "react";
import { requestFeaturedAction, saveVendorProfile, type VendorInput } from "@/app/actions/vendor";
import { CITIES, pick, type L10n } from "@/lib/config";
import { useI18n } from "@/lib/i18n/client";
import { useToast } from "@/components/toast";
import { ImageUploader } from "@/components/uploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={cn("block space-y-1.5", wide && "sm:col-span-2")}>
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

type Category = { slug: string; icon: string; name: L10n };

export function VendorForm({ initial, categories }: { initial: VendorInput; categories: Category[] }) {
  const { t, locale } = useI18n();
  const toast = useToast();
  const p = t.vendorPanel;
  const [d, setD] = useState<VendorInput>(initial);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const set = <K extends keyof VendorInput>(k: K, v: VendorInput[K]) => setD((x) => ({ ...x, [k]: v }));
  const text = (k: "name" | "phone" | "whatsapp" | "viber" | "instagram" | "website" | "facebook" | "address" | "mapUrl" | "shortKa" | "shortEn") => ({
    value: d[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(k, e.target.value),
  });
  const numField = (k: "priceFrom" | "priceTo" | "capacity") => (
    <Input type="number" min={0} value={d[k]} onChange={(e) => set(k, e.target.value === "" ? "" : Number(e.target.value))} className="h-10" />
  );

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        start(async () => {
          const res = await saveVendorProfile({ ...d, services: d.services.filter((s) => s.name.trim()) });
          if (res?.ok) toast(t.common.saved);
          else setError(res?.error ?? t.common.error);
        });
      }}
    >
      <section className="grid gap-4 rounded-2xl border bg-card p-5 sm:grid-cols-2">
        <Field label={p.name} wide><Input {...text("name")} required maxLength={100} className="h-10" /></Field>
        <Field label={p.category}>
          <NativeSelect value={d.category} onChange={(e) => set("category", e.target.value)} required className="h-10">
            <option value="">—</option>
            {categories.map((c) => <option key={c.slug} value={c.slug}>{pick(c.name, locale)}</option>)}
          </NativeSelect>
        </Field>
        <Field label={p.city}>
          <NativeSelect value={d.city} onChange={(e) => set("city", e.target.value)} required className="h-10">
            <option value="">—</option>
            {CITIES.map((c) => <option key={c.id} value={c.id}>{pick(c.name, locale)}</option>)}
          </NativeSelect>
        </Field>
        <Field label={p.priceFrom}>{numField("priceFrom")}</Field>
        <Field label={p.priceTo}>{numField("priceTo")}</Field>
        <Field label={p.capacity}>{numField("capacity")}</Field>
        <Field label={p.phone}><Input {...text("phone")} type="tel" placeholder={p.phonePlaceholder} className="h-10" /></Field>
        <Field label={p.whatsapp}><Input {...text("whatsapp")} type="tel" placeholder={p.phonePlaceholder} className="h-10" /></Field>
        <Field label={p.viber}><Input {...text("viber")} type="tel" placeholder={p.phonePlaceholder} className="h-10" /></Field>
        <Field label={p.address}><Input {...text("address")} maxLength={200} className="h-10" /></Field>
        <Field label={p.mapUrl} wide><Input {...text("mapUrl")} placeholder="https://maps.app.goo.gl/…" className="h-10" /></Field>
        {/* Optional links: fill only what the business has; the profile shows only filled ones. */}
        <div className="space-y-1 sm:col-span-2">
          <p className="text-sm font-medium">{p.links}</p>
          <p className="text-sm text-muted-foreground">{p.linksHint}</p>
        </div>
        <Field label={p.website}><Input {...text("website")} inputMode="url" placeholder="example.ge" maxLength={300} className="h-10" /></Field>
        <Field label={p.facebook}><Input {...text("facebook")} inputMode="url" placeholder="facebook.com/…" maxLength={300} className="h-10" /></Field>
        <Field label={p.instagram}><Input {...text("instagram")} placeholder="@" maxLength={120} className="h-10" /></Field>
      </section>

      <section className="space-y-4 rounded-2xl border bg-card p-5">
        <Field label={p.shortKa}><Input {...text("shortKa")} required maxLength={160} className="h-10" /></Field>
        <Field label={p.shortEn}><Input {...text("shortEn")} maxLength={160} className="h-10" /></Field>
        <Field label={p.descKa}><Textarea value={d.descKa} onChange={(e) => set("descKa", e.target.value)} required rows={5} maxLength={5000} /></Field>
        <Field label={p.descEn}><Textarea value={d.descEn} onChange={(e) => set("descEn", e.target.value)} rows={3} maxLength={5000} /></Field>
      </section>

      <section className="space-y-3 rounded-2xl border bg-card p-5">
        <p className="font-medium">{p.services}</p>
        {d.services.map((s, i) => (
          <div key={i} className="flex gap-2">
            <Input value={s.name} onChange={(e) => set("services", d.services.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder={p.serviceName} maxLength={120} className="h-10 flex-1" />
            <Input type="number" min={0} value={s.price} onChange={(e) => set("services", d.services.map((x, j) => (j === i ? { ...x, price: Number(e.target.value) || 0 } : x)))} aria-label={p.servicePrice} className="h-10 w-28" />
            <button type="button" aria-label={t.common.delete} onClick={() => set("services", d.services.filter((_, j) => j !== i))} className="flex min-w-11 items-center justify-center text-muted-foreground hover:text-destructive"><X aria-hidden className="size-4" /></button>
          </div>
        ))}
        {d.services.length < 30 && (
          <Button type="button" variant="outline" className="rounded-full" onClick={() => set("services", [...d.services, { name: "", price: 0 }])}>{p.addService}</Button>
        )}
      </section>

      <section className="space-y-3 rounded-2xl border bg-card p-5">
        <p className="font-medium">{p.photos} ({d.photos.length}/12)</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {d.photos.map((src) => (
            <div key={src} className={cn("relative overflow-hidden rounded-lg border-2", d.coverUrl === src ? "border-gold" : "border-transparent")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="aspect-square w-full object-cover" />
              <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
                {d.coverUrl !== src ? (
                  <button type="button" onClick={() => set("coverUrl", src)} className="rounded-full bg-card/90 px-2 text-xs">{p.makeCover}</button>
                ) : (
                  <span className="rounded-full bg-gold px-2 text-xs text-gold-foreground">{p.cover}</span>
                )}
                <button type="button" aria-label={t.common.delete} onClick={() => setD((x) => ({ ...x, photos: x.photos.filter((y) => y !== src), coverUrl: x.coverUrl === src ? "" : x.coverUrl }))} className="flex size-8 items-center justify-center rounded-full bg-card/90"><X aria-hidden className="size-4" /></button>
              </div>
            </div>
          ))}
        </div>
        {d.photos.length < 12 && (
          <ImageUploader multiple onUploaded={(url) => setD((x) => ({ ...x, photos: [...x.photos, url].slice(0, 12), coverUrl: x.coverUrl || url }))} />
        )}
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" className="h-11 rounded-full px-6" disabled={pending}>{pending ? t.common.saving : p.submit}</Button>
        {error && <span className="text-sm text-destructive">{error}</span>}
      </div>
      <p className="text-xs text-muted-foreground">{p.editNote}</p>
    </form>
  );
}

export function FeaturedRequest({ requested }: { requested: boolean }) {
  const { t } = useI18n();
  const [pending, start] = useTransition();
  return (
    <Button type="button" variant={requested ? "ghost" : "default"} disabled={pending} className="h-10 rounded-full px-5" onClick={() => start(() => requestFeaturedAction(!requested))}>
      {requested ? t.vendorPanel.cancelFeatured : t.vendorPanel.requestFeatured}
    </Button>
  );
}
