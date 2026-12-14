"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { saveWedding, type WeddingInput } from "@/app/actions/wedding";
import { TEMPLATES } from "@/lib/config";
import { useI18n } from "@/lib/i18n/client";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Uploader } from "@/components/uploader";
import { cn } from "@/lib/utils";

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 rounded-xl border bg-card p-5">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function WeddingForm({ initial, videoAllowed }: { initial: WeddingInput; videoAllowed: boolean }) {
  const { t } = useI18n();
  const [d, setD] = useState<WeddingInput>(initial);
  const [msg, setMsg] = useState<{ ok?: boolean; error?: string }>();
  const [pending, start] = useTransition();
  const set = <K extends keyof WeddingInput>(k: K, v: WeddingInput[K]) => setD((p) => ({ ...p, [k]: v }));
  const setItem = (i: number, k: keyof WeddingInput["schedule"][number], v: string) =>
    set("schedule", d.schedule.map((s, j) => (j === i ? { ...s, [k]: v } : s)));

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => setMsg(await saveWedding(d)));
      }}
    >
      <Section title={t.dash.wedding}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t.wedding.partner1}>
            <Input value={d.partner1} onChange={(e) => set("partner1", e.target.value)} maxLength={60} />
          </Field>
          <Field label={t.wedding.partner2}>
            <Input value={d.partner2} onChange={(e) => set("partner2", e.target.value)} maxLength={60} />
          </Field>
          <Field label={t.wedding.date}>
            <Input type="date" value={d.date} onChange={(e) => set("date", e.target.value)} />
          </Field>
          <Field label={t.wedding.rsvpDeadline}>
            <Input type="date" value={d.rsvpDeadline} onChange={(e) => set("rsvpDeadline", e.target.value)} />
          </Field>
        </div>
        <Field label={t.wedding.welcomeText}>
          <Textarea
            value={d.welcomeText}
            onChange={(e) => set("welcomeText", e.target.value)}
            placeholder={t.wedding.welcomePlaceholder}
            maxLength={1000}
          />
        </Field>
      </Section>

      <Section title={t.wedding.template}>
        <div className="grid grid-cols-3 gap-3">
          {TEMPLATES.map((tpl) => (
            <button
              key={tpl}
              type="button"
              onClick={() => set("template", tpl)}
              className={cn(
                `tpl-${tpl} flex h-24 items-center justify-center rounded-lg border-2 p-2 text-center text-sm font-medium`,
                d.template === tpl ? "border-primary" : "border-transparent",
              )}
            >
              <span className="tpl-accent">{t.wedding.templates[tpl]}</span>
            </button>
          ))}
        </div>
        <div className="space-y-2">
          <span className="text-sm font-medium">{t.wedding.cover}</span>
          {d.coverUrl && (
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={d.coverUrl} alt="" className="h-20 w-28 rounded-lg object-cover" />
              <Button type="button" variant="ghost" size="sm" onClick={() => set("coverUrl", "")}>
                {t.common.delete}
              </Button>
            </div>
          )}
          <Uploader kind="image" onUploaded={(url) => set("coverUrl", url)} />
        </div>
      </Section>

      <Section title={t.wedding.schedule}>
        {d.schedule.map((s, i) => (
          <div key={i} className="grid gap-2 rounded-lg border p-3 sm:grid-cols-[90px_1fr_1fr_1fr_auto]">
            <Input type="time" value={s.time} onChange={(e) => setItem(i, "time", e.target.value)} aria-label={t.wedding.scheduleTime} />
            <Input value={s.title} onChange={(e) => setItem(i, "title", e.target.value)} placeholder={t.wedding.scheduleTitlePlaceholder} aria-label={t.wedding.scheduleTitle} />
            <Input value={s.place} onChange={(e) => setItem(i, "place", e.target.value)} placeholder={t.wedding.schedulePlace} aria-label={t.wedding.schedulePlace} />
            <Input value={s.mapUrl} onChange={(e) => setItem(i, "mapUrl", e.target.value)} placeholder={t.wedding.scheduleMap} aria-label={t.wedding.scheduleMap} />
            <Button type="button" variant="ghost" onClick={() => set("schedule", d.schedule.filter((_, j) => j !== i))}>✕</Button>
          </div>
        ))}
        {d.schedule.length < 10 && (
          <Button
            type="button"
            variant="outline"
            onClick={() => set("schedule", [...d.schedule, { time: "", title: "", place: "", mapUrl: "" }])}
          >
            + {t.wedding.addScheduleItem}
          </Button>
        )}
      </Section>

      <Section title={`🏺 ${t.wedding.kulabaTitle}`}>
        <p className="text-sm text-muted-foreground">{t.wedding.kulabaHelp}</p>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={d.kulabaEnabled} onChange={(e) => set("kulabaEnabled", e.target.checked)} className="size-4 accent-[var(--primary)]" />
          {t.wedding.kulabaEnabled}
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t.wedding.iban} className="sm:col-span-3">
            <Input value={d.iban} onChange={(e) => set("iban", e.target.value)} placeholder="GE00TB0000000000000000" className="font-mono uppercase" />
          </Field>
          <Field label={t.wedding.bankName}>
            <Input value={d.bankName} onChange={(e) => set("bankName", e.target.value)} placeholder="TBC / Bank of Georgia" />
          </Field>
          <Field label={t.wedding.accountHolder} className="sm:col-span-2">
            <Input value={d.accountHolder} onChange={(e) => set("accountHolder", e.target.value)} />
          </Field>
        </div>
      </Section>

      <Section title={`🎬 ${t.wedding.video}`}>
        {videoAllowed ? (
          <>
            <p className="text-sm text-muted-foreground">{t.wedding.videoHelp}</p>
            {d.videoUrl && (
              <div className="space-y-2">
                <video src={d.videoUrl} controls className="max-h-64 rounded-lg" />
                <Button type="button" variant="ghost" size="sm" onClick={() => set("videoUrl", "")}>{t.wedding.removeVideo}</Button>
              </div>
            )}
            <Uploader kind="video" onUploaded={(url) => set("videoUrl", url)} />
          </>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-muted-foreground">🔒 {t.wedding.videoLocked}</p>
            <Link href="/dashboard/plan" className={buttonVariants({ variant: "outline", size: "sm" })}>{t.wedding.upgrade}</Link>
          </div>
        )}
      </Section>

      <div className="sticky bottom-4 flex items-center gap-3 rounded-xl border bg-background/95 p-3 shadow-sm backdrop-blur">
        <Button type="submit" className="h-10 px-6" disabled={pending}>
          {pending ? t.common.loading : t.common.save}
        </Button>
        <Link href="/dashboard/preview" className={buttonVariants({ variant: "outline", className: "h-10" })}>
          {t.dash.preview}
        </Link>
        {msg?.ok && !pending && <span className="text-sm text-green-700">✓ {t.common.saved}</span>}
        {msg?.error && <span className="text-sm text-destructive">{msg.error}</span>}
      </div>
    </form>
  );
}
