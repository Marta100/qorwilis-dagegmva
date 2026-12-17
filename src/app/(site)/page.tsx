import Link from "next/link";
import { PLANS, pick } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { featuredVendors, listCategories } from "@/lib/dataService";
import { buttonVariants } from "@/components/ui/button";
import { VendorCard } from "@/components/vendor-card";
import { BusinessButton } from "@/components/business-modal";

export default async function Home() {
  const [{ t, locale }, categories, featured] = await Promise.all([getI18n(), listCategories(), featuredVendors(3)]);
  const h = t.home;
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b">
        <div className="pointer-events-none absolute -left-24 -top-24 size-96 rounded-full bg-champagne blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-0 size-96 rounded-full bg-sage-soft blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-[1.15fr_1fr] md:py-24">
          <div>
            <p className="mb-4 text-sm font-semibold text-primary">{h.eyebrow}</p>
            <h1 className="text-4xl font-semibold leading-tight md:text-5xl lg:text-6xl">{h.heroTitle}</h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">{h.heroText}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/register" className={buttonVariants({ className: "h-12 rounded-full px-7 text-base shadow-md" })}>
                ✉ {h.ctaInvite}
              </Link>
              <Link href="/vendors" className={buttonVariants({ variant: "outline", className: "h-12 rounded-full px-7 text-base" })}>
                {h.ctaVendors}
              </Link>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
              <li>✓ {fmt(h.freeNote, { n: PLANS.free.limit })}</li>
              <li>✓ {h.trust1}</li>
              <li>✓ {h.trust2}</li>
            </ul>
          </div>

          {/* Invitation preview */}
          <div className="relative mx-auto w-full max-w-sm">
            <div className="tpl-georgian rounded-3xl p-3 shadow-xl">
              <div className="tpl-frame rounded-2xl bg-card/80 px-6 py-8 text-center">
                <p className="text-sm tpl-accent">{t.invite.invited}</p>
                <p className="mt-3 font-heading text-3xl font-semibold">ნინო & გიორგი</p>
                <p className="mt-2 text-sm">12.06 · 15:00 · თელავი</p>
                <div className="mx-auto my-4 h-px w-16 bg-gold" />
                <div className="space-y-1 text-left text-xs">
                  {["13:00 ხელმოწერა", "15:00 ჯვრისწერა", "19:00 ქორწილი"].map((x) => (
                    <p key={x} className="flex gap-2"><span className="text-gold">◆</span>{x}</p>
                  ))}
                </div>
                <div className="mt-5 grid grid-cols-3 gap-1.5 text-[11px]">
                  <span className="rounded-full bg-primary py-1.5 text-primary-foreground">{t.rsvp.yes}</span>
                  <span className="rounded-full border py-1.5">{t.rsvp.maybe}</span>
                  <span className="rounded-full border py-1.5">{t.rsvp.no}</span>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 -left-6 rounded-2xl border bg-card px-4 py-3 text-sm shadow-lg">
              <p className="font-medium">{h.previewGuest}</p>
              <p className="text-sage">{h.previewStatus}</p>
            </div>
            <div className="absolute -right-4 -top-4 rounded-2xl border bg-card px-4 py-2 text-center shadow-lg">
              <p className="text-2xl font-semibold text-primary">27</p>
              <p className="text-[11px] text-muted-foreground">{t.kpi.confirmed}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-semibold">{h.categoriesTitle}</h2>
        <p className="mb-8 mt-2 text-center text-muted-foreground">{h.categoriesText}</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7 max-sm:[&>*:last-child:nth-child(odd)]:col-span-2">
          {categories.map((c) => (
            <Link
              key={c.slug}
              href={`/vendors?category=${c.slug}`}
              className="flex flex-col items-center gap-2 rounded-2xl border bg-card p-5 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-gold"
            >
              <span className="flex size-14 items-center justify-center rounded-full bg-champagne text-3xl">{c.icon}</span>
              <span className="text-sm font-medium leading-snug">{pick(c.name, locale)}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y bg-card/60">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="mb-10 text-center text-3xl font-semibold">{h.howTitle}</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              [h.s1Title, h.s1Text],
              [h.s2Title, h.s2Text],
              [h.s3Title, h.s3Text],
            ].map(([title, text], i) => (
              <div key={title} className="text-center">
                <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-primary font-heading text-xl text-primary-foreground">{i + 1}</div>
                <h3 className="mb-2 text-xl font-semibold">{title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="mb-10 text-center text-3xl font-semibold">{h.featuresTitle}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["✅", h.f1Title, h.f1Text, "bg-sage-soft"],
            ["🏺", h.f2Title, h.f2Text, "bg-champagne"],
            ["🧮", h.f3Title, h.f3Text, "bg-terracotta-soft"],
            ["📸", h.f4Title, h.f4Text, "bg-amber-soft"],
          ].map(([icon, title, text, bg]) => (
            <div key={title} className="rounded-2xl border bg-card p-6 shadow-sm">
              <div className={`mb-4 flex size-12 items-center justify-center rounded-xl text-2xl ${bg}`}>{icon}</div>
              <h3 className="mb-2 text-lg font-semibold">{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured vendors */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-16">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="text-3xl font-semibold">{h.featuredTitle}</h2>
            <Link href="/vendors" className="flex h-11 items-center text-sm font-medium text-primary hover:underline">{h.seeAll}</Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((v) => (
              <VendorCard key={v._id} v={v} category={categories.find((c) => c.slug === v.category)} locale={locale} t={t} />
            ))}
          </div>
        </section>
      )}

      {/* Pricing */}
      <section className="border-t bg-card/60">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-center text-3xl font-semibold">{t.pricing.title}</h2>
          <p className="mt-3 text-center text-lg">{fmt(h.pricingTeaser, { free: PLANS.free.limit, from: PLANS.p100.price })}</p>
          <p className="mt-1 text-center text-muted-foreground">{t.pricing.subtitle}</p>
          <div className="mt-6 text-center">
            <Link href="/pricing" className={buttonVariants({ variant: "outline", className: "h-11 rounded-full px-6" })}>{h.pricingLink}</Link>
          </div>
        </div>
      </section>

      {/* For business */}
      <section className="mx-auto max-w-6xl px-4 pt-16">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-r from-sage to-[color-mix(in_oklch,var(--sage),black_15%)] p-8 text-white md:flex-row md:items-center md:p-10">
          <div>
            <h2 className="text-2xl font-semibold md:text-3xl">{h.businessTitle}</h2>
            <p className="mt-2 max-w-2xl text-white/85">{h.businessText}</p>
          </div>
          <BusinessButton className="min-h-11 whitespace-normal rounded-full bg-white px-6 py-2 text-center font-medium text-sage shadow hover:bg-white/90">
            {t.business.title}
          </BusinessButton>
        </div>
      </section>
    </>
  );
}
