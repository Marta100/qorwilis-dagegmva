import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import { PLANS, pick } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { featuredVendors, listCategories } from "@/lib/dataService";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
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
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <h2 className="text-center text-3xl font-semibold">{h.categoriesTitle}</h2>
        <p className="mb-10 mt-3 text-center text-lg text-muted-foreground">{h.categoriesText}</p>
        <div className="flex flex-wrap justify-center gap-4 sm:gap-6">
          {categories.map((c) => (
            <Link
              key={c.slug}
              href={`/vendors?category=${c.slug}`}
              className="flex w-[calc(50%-0.5rem)] flex-col items-center gap-4 rounded-2xl border bg-card px-4 py-8 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-gold sm:w-[calc(33.333%-1rem)] lg:w-[calc(25%-1.125rem)]"
            >
              <span className="flex size-20 items-center justify-center rounded-full bg-champagne text-primary"><CategoryIcon slug={c.slug} className="size-9" strokeWidth={1.5} /></span>
              <span className="text-lg font-medium leading-snug">{pick(c.name, locale)}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y bg-card/60">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <h2 className="mb-10 text-center text-3xl font-semibold">{h.howTitle}</h2>
          <div className="grid gap-12 md:grid-cols-3">
            {[
              [h.s1Title, h.s1Text],
              [h.s2Title, h.s2Text],
              [h.s3Title, h.s3Text],
            ].map(([title, text], i) => (
              <div key={title} className="text-center">
                <div className="mx-auto mb-6 flex size-16 items-center justify-center rounded-full bg-primary font-heading text-3xl text-primary-foreground">{i + 1}</div>
                <h3 className="mb-3 text-2xl font-semibold">{title}</h3>
                <p className="mx-auto max-w-sm text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <h2 className="mb-10 text-center text-3xl font-semibold">{h.featuresTitle}</h2>
        <div className="grid gap-6 md:grid-cols-2">
          {[
            // Each card shows a slice of the real product instead of an icon tile.
            { title: h.f1Title, text: h.f1Text, demo: (
              <div className="flex flex-wrap gap-2">
                <Badge variant="success" className="text-base">{t.rsvp.yes} · +2</Badge>
                <Badge variant="danger" className="text-base">{t.rsvp.no}</Badge>
              </div>
            ) },
            { title: h.f2Title, text: h.f2Text, demo: <p className="font-mono text-base">GE29 TB00 0000 0000 0000 01</p> },
            { title: h.f3Title, text: h.f3Text, demo: <p className="text-lg tabular-nums">16 × 120 ₾ + 3 × 60 ₾ = <b className="text-primary">2,100 ₾</b></p> },
            { title: h.f4Title, text: h.f4Text, demo: (
              <div aria-hidden className="grid w-full grid-cols-6 gap-2">
                {["bg-champagne", "bg-sage-soft", "bg-terracotta-soft", "bg-amber-soft", "bg-champagne", "bg-sage-soft"].map((bg, i) => <span key={i} className={`aspect-square rounded ${bg}`} />)}
              </div>
            ) },
          ].map(({ title, text, demo }) => (
            <Card key={title} className="pb-0">
              <CardHeader><h3 className="text-2xl font-semibold">{title}</h3></CardHeader>
              <CardContent className="flex-1 text-muted-foreground">{text}</CardContent>
              <CardFooter className="min-h-20 *:min-w-0">{demo}</CardFooter>
            </Card>
          ))}
        </div>
      </section>

      {/* Featured vendors */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-3xl font-semibold">{h.featuredTitle}</h2>
            <Link href="/vendors" className={buttonVariants({ variant: "outline" })}>{h.seeAll}</Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((v) => (
              <VendorCard key={v._id} v={v} category={categories.find((c) => c.slug === v.category)} locale={locale} t={t} />
            ))}
          </div>
        </section>
      )}

      {/* Pricing */}
      <section className="border-t bg-card/60">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
          <h2 className="text-center text-3xl font-semibold">{t.pricing.title}</h2>
          <p className="mt-4 text-center text-xl">{fmt(h.pricingTeaser, { free: PLANS.free.limit, from: PLANS.p100.price })}</p>
          <p className="mt-1 text-center text-muted-foreground">{t.pricing.subtitle}</p>
          <div className="mt-8 text-center">
            <Link href="/pricing" className={buttonVariants({ variant: "outline", size: "lg" })}>{h.pricingLink}</Link>
          </div>
        </div>
      </section>

      {/* For business */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <Card className="items-start justify-between gap-8 border-0 bg-gradient-to-r from-[#5d1a29] to-[#4a1521] p-8 text-white md:flex-row md:items-center md:p-14">
          <div>
            <h2 className="text-3xl font-semibold">{h.businessTitle}</h2>
            <p className="mt-3 max-w-2xl text-lg text-white/95">{h.businessText}</p>
          </div>
          <BusinessButton size="lg" className="bg-white text-[#4a1521] hover:bg-white/90">
            {t.business.title}
          </BusinessButton>
        </Card>
      </section>
    </>
  );
}
