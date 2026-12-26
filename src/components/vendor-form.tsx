"use client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FieldError } from "@/components/ui/field";
import { FormField } from "@/components/form-field";
import { X } from "lucide-react";
import { useState, useTransition } from "react";
import { requestFeaturedAction, saveVendorProfile, type VendorInput } from "@/app/actions/vendor";
import { CITIES, pick, type L10n } from "@/lib/config";
import { useI18n } from "@/lib/i18n/client";
import { orElse } from "@/components/form-action";
import { succeeded, useToast } from "@/components/toast";
import { ImageUploader } from "@/components/uploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";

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
    <Input type="number" min={0} value={d[k]} onChange={(e) => set(k, e.target.value === "" ? "" : Number(e.target.value))} />
  );

  return (
    <form
      className="space-y-7"
      onSubmit={(e) => {
        e.preventDefault();
        setError("");
        start(async () => {
          const res = await orElse(saveVendorProfile({ ...d, services: d.services.filter((s) => s.name.trim()) }), { ok: false, error: t.upload.network });
          if (res?.ok) toast(t.common.saved);
          else setError(res?.error ?? t.common.error);
        });
      }}
    >
      <Card><CardContent className="grid gap-6 sm:grid-cols-2">
        <FormField label={p.name} className="sm:col-span-2"><Input {...text("name")} required maxLength={100} /></FormField>
        <FormField label={p.category}>
          <NativeSelect value={d.category} onChange={(e) => set("category", e.target.value)} required>
            <NativeSelectOption value="">—</NativeSelectOption>
            {categories.map((c) => <NativeSelectOption key={c.slug} value={c.slug}>{pick(c.name, locale)}</NativeSelectOption>)}
          </NativeSelect>
        </FormField>
        <FormField label={p.city}>
          <NativeSelect value={d.city} onChange={(e) => set("city", e.target.value)} required>
            <NativeSelectOption value="">—</NativeSelectOption>
            {CITIES.map((c) => <NativeSelectOption key={c.id} value={c.id}>{pick(c.name, locale)}</NativeSelectOption>)}
          </NativeSelect>
        </FormField>
        <FormField label={p.priceFrom}>{numField("priceFrom")}</FormField>
        <FormField label={p.priceTo}>{numField("priceTo")}</FormField>
        <FormField label={p.capacity}>{numField("capacity")}</FormField>
        <FormField label={p.phone}><Input {...text("phone")} type="tel" placeholder={p.phonePlaceholder} /></FormField>
        <FormField label={p.whatsapp}><Input {...text("whatsapp")} type="tel" placeholder={p.phonePlaceholder} /></FormField>
        <FormField label={p.viber}><Input {...text("viber")} type="tel" placeholder={p.phonePlaceholder} /></FormField>
        <FormField label={p.address}><Input {...text("address")} maxLength={200} /></FormField>
        <FormField label={p.mapUrl} className="sm:col-span-2"><Input {...text("mapUrl")} placeholder="https://maps.app.goo.gl/…" /></FormField>
        {/* Optional links: fill only what the business has; the profile shows only filled ones. */}
        <div className="space-y-1 sm:col-span-2">
          <p className="text-xl font-semibold">{p.links}</p>
          <p className="text-sm text-muted-foreground">{p.linksHint}</p>
        </div>
        <FormField label={p.website}><Input {...text("website")} inputMode="url" placeholder="example.ge" maxLength={300} /></FormField>
        <FormField label={p.facebook}><Input {...text("facebook")} inputMode="url" placeholder="facebook.com/…" maxLength={300} /></FormField>
        <FormField label={p.instagram}><Input {...text("instagram")} placeholder="@" maxLength={120} /></FormField>
      </CardContent></Card>

      <Card><CardContent className="space-y-6">
        <FormField label={p.shortKa}><Input {...text("shortKa")} required maxLength={160} /></FormField>
        <FormField label={p.shortEn}><Input {...text("shortEn")} maxLength={160} /></FormField>
        <FormField label={p.descKa}><Textarea value={d.descKa} onChange={(e) => set("descKa", e.target.value)} required rows={5} maxLength={5000} /></FormField>
        <FormField label={p.descEn}><Textarea value={d.descEn} onChange={(e) => set("descEn", e.target.value)} rows={3} maxLength={5000} /></FormField>
      </CardContent></Card>

      <Card><CardContent className="space-y-5">
        <p className="text-xl font-semibold">{p.services}</p>
        {d.services.map((s, i) => (
          <div key={i} className="flex flex-wrap gap-3">
            <Input value={s.name} onChange={(e) => set("services", d.services.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} placeholder={p.serviceName} maxLength={120} className="min-w-56 flex-1 basis-full sm:basis-0" />
            <Input type="number" min={0} value={s.price} onChange={(e) => set("services", d.services.map((x, j) => (j === i ? { ...x, price: Number(e.target.value) || 0 } : x)))} aria-label={p.servicePrice} className="w-36 max-sm:flex-1" />
            <Button type="button" variant="ghost" size="icon" aria-label={t.common.delete} onClick={() => set("services", d.services.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-destructive"><X aria-hidden /></Button>
          </div>
        ))}
        {d.services.length < 30 && (
          <Button type="button" variant="outline" onClick={() => set("services", [...d.services, { name: "", price: 0 }])}>{p.addService}</Button>
        )}
      </CardContent></Card>

      <Card><CardContent className="space-y-5">
        <p className="text-xl font-semibold">{p.photos} ({d.photos.length}/12)</p>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {d.photos.map((src) => (
            <div key={src} className={cn("relative overflow-hidden rounded-xl border-2", d.coverUrl === src ? "border-gold" : "border-transparent")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="aspect-square w-full object-cover" />
              <div className="absolute inset-x-2 bottom-2 flex flex-wrap items-center justify-between gap-1">
                {d.coverUrl !== src ? (
                  <Button type="button" variant="secondary" size="sm" className="px-3" onClick={() => set("coverUrl", src)}>{p.makeCover}</Button>
                ) : (
                  <Badge variant="gold">{p.cover}</Badge>
                )}
                <Button type="button" variant="secondary" size="icon-sm" aria-label={t.common.delete} onClick={() => setD((x) => ({ ...x, photos: x.photos.filter((y) => y !== src), coverUrl: x.coverUrl === src ? "" : x.coverUrl }))} className="ml-auto"><X aria-hidden /></Button>
              </div>
            </div>
          ))}
        </div>
        {d.photos.length < 12 && (
          <ImageUploader multiple onUploaded={(url) => setD((x) => ({ ...x, photos: [...x.photos, url].slice(0, 12), coverUrl: x.coverUrl || url }))} />
        )}
      </CardContent></Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" disabled={pending}>{pending ? t.common.saving : p.submit}</Button>
        <FieldError>{error}</FieldError>
      </div>
      <p className="text-sm text-muted-foreground">{p.editNote}</p>
    </form>
  );
}

export function FeaturedRequest({ requested }: { requested: boolean }) {
  const { t } = useI18n();
  const toast = useToast();
  const [pending, start] = useTransition();
  // A failure must not reach the error screen: it would wipe the unsaved profile on the same page.
  const toggle = () =>
    start(async () => {
      if (!(await succeeded(requestFeaturedAction(!requested)))) toast(t.common.error, "error");
    });
  return (
    <Button type="button" variant={requested ? "ghost" : "default"} disabled={pending} onClick={toggle}>
      {requested ? t.vendorPanel.cancelFeatured : t.vendorPanel.requestFeatured}
    </Button>
  );
}
