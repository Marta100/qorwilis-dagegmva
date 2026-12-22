import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import { PLANS, pick } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { featuredVendors, listCategories } from "@/lib/dataService";
import { buttonVariants } from "@/components/ui/button";
import { VendorCard } from "@/components/vendor-card";
import { BusinessButton } from "@/components/business-modal";
import { EventCards, HomeHero, HomeStrip } from "@/components/home-hero";
import { getSession } from "@/lib/auth";

export default async function Home() {
  const [{ t, locale }, categories, featured, session] = await Promise.all([getI18n(), listCategories(), featuredVendors(3), getSession()]);
  const h = t.home;
  const createHref = session?.role === "host" ? "/dashboard#create" : "/register";
  return (
    <>
      {/* Signed-in hosts go straight to creating an event. */}
      <HomeHero t={t} href={createHref} />
      <EventCards t={t} href={createHref} />
      <HomeStrip t={t} href={createHref} />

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
              <span className="flex size-14 items-center justify-center rounded-full bg-champagne text-primary"><CategoryIcon slug={c.slug} className="size-6" strokeWidth={1.5} /></span>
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
            // Each card shows a slice of the real product instead of an icon tile.
            { title: h.f1Title, text: h.f1Text, demo: (
              <div className="flex flex-wrap gap-1.5 text-xs">
                <span className="rounded-full border border-sage/40 bg-sage-soft px-2.5 py-1 font-medium text-sage-ink">{t.rsvp.yes} · +2</span>
                <span className="rounded-full border border-terracotta/40 bg-terracotta-soft px-2.5 py-1 font-medium text-terracotta">{t.rsvp.no}</span>
              </div>
            ) },
            { title: h.f2Title, text: h.f2Text, demo: <p className="font-mono text-xs tracking-tight">GE29 TB00 0000 0000 0000 01</p> },
            { title: h.f3Title, text: h.f3Text, demo: <p className="text-xs tabular-nums">16 × 120 ₾ + 3 × 60 ₾ = <b className="text-primary">2,100 ₾</b></p> },
            { title: h.f4Title, text: h.f4Text, demo: (
              <div aria-hidden className="grid w-28 grid-cols-3 gap-1">
                {["bg-champagne", "bg-sage-soft", "bg-terracotta-soft", "bg-amber-soft", "bg-champagne", "bg-sage-soft"].map((bg, i) => <span key={i} className={`aspect-square rounded ${bg}`} />)}
              </div>
            ) },
          ].map(({ title, text, demo }) => (
            <div key={title} className="flex flex-col rounded-2xl border bg-card p-6 shadow-sm">
              <h3 className="mb-2 text-lg font-semibold">{title}</h3>
              <p className="mb-4 text-sm leading-relaxed text-muted-foreground">{text}</p>
              <div className="mt-auto border-t pt-4">{demo}</div>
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
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-gradient-to-r from-[#5d1a29] to-[#4a1521] p-8 text-white md:flex-row md:items-center md:p-10">
          <div>
            <h2 className="text-2xl font-semibold md:text-3xl">{h.businessTitle}</h2>
            <p className="mt-2 max-w-2xl text-white/95">{h.businessText}</p>
          </div>
          <BusinessButton className="min-h-11 whitespace-normal rounded-full bg-white px-6 py-2 text-center font-medium text-[#4a1521] shadow hover:bg-white/90">
            {t.business.title}
          </BusinessButton>
        </div>
      </section>
    </>
  );
}
