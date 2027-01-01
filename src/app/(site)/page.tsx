import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { PLANS, pick } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { featuredVendors, listCategories } from "@/lib/dataService";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { VendorCard } from "@/components/vendor-card";
import { BusinessButton } from "@/components/business-modal";
import { ClothEdge, EventCards, HomeFeatures, HomeHero, HomeStrip } from "@/components/home-hero";
import { getSession } from "@/lib/auth";

export default async function Home() {
  const [{ t, locale }, categories, featured, session] = await Promise.all([getI18n(), listCategories(), featuredVendors(3), getSession()]);
  const h = t.home;
  const createHref = session?.role === "host" ? "/dashboard#create" : "/register";
  return (
    <>
      {/* Signed-in hosts go straight to creating an event. */}
      <HomeHero t={t} href={createHref} />
      <HomeStrip t={t} />
      <EventCards t={t} href={createHref} />
      <HomeFeatures t={t} rows={[
        // Each row shows a slice of the real product.
        { title: h.f1Title, text: h.f1Text, demo: (
          <div className="flex flex-wrap gap-2">
            <Badge variant="success" className="text-base">{t.rsvp.yes} · +2</Badge>
            <Badge variant="danger" className="text-base">{t.rsvp.no}</Badge>
          </div>
        ) },
        { title: h.f2Title, text: h.f2Text, demo: <p className="text-base tabular-nums">GE29 TB00 0000 0000 0000 01</p> },
        { title: h.f3Title, text: h.f3Text, demo: <p className="tabular-nums">16 × 120 ₾ + 3 × 60 ₾ = <b className="text-primary">2,100 ₾</b></p> },
        { title: h.f4Title, text: h.f4Text, demo: (
          <div aria-hidden className="flex gap-2">
            {["wedding", "birthday", "christening", "other"].map((p) => <Image key={p} src={`/photos/${p}.webp`} alt="" width={56} height={56} className="size-14 rounded-lg object-cover" />)}
          </div>
        ) },
      ]} />

      {/* How it works */}
      <section id="how" className="on-dark relative scroll-mt-16 bg-background text-foreground">
        <div className="mx-auto grid max-w-7xl gap-x-20 gap-y-10 px-4 pb-24 pt-16 sm:px-6 lg:grid-cols-[30rem_1fr] lg:items-center lg:pb-36 lg:pt-20">
          <div className="relative mx-auto aspect-[4/5] w-full max-w-80 overflow-hidden rounded-t-full lg:max-w-none">
            <Image src="/photos/bouquet.webp" alt="" fill sizes="(min-width: 1024px) 364px, 320px" className="object-cover" />
          </div>
          <div>
            <h2 className="text-4xl font-normal leading-tight">{h.howTitle}</h2>
            <ol className="mt-8 space-y-8">
              {[
                [h.s1Title, h.s1Text],
                [h.s2Title, h.s2Text],
                [h.s3Title, h.s3Text],
              ].map(([title, text], i) => (
                <li key={title} className="flex gap-5">
                  <span aria-hidden className="flex size-12 shrink-0 items-center justify-center rounded-full border border-gold font-heading text-xl text-gold">{i + 1}</span>
                  <div>
                    <h3 className="text-2xl font-normal leading-snug">{title}</h3>
                    <p className="mt-2 max-w-xl text-muted-foreground">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <ClothEdge flip />
      </section>

      {/* Categories */}
      <section className="mx-auto grid max-w-7xl gap-x-20 gap-y-8 px-4 pb-24 pt-16 sm:px-6 lg:grid-cols-[30rem_1fr]">
        <div>
          <h2 className="text-3xl font-normal leading-tight">{h.categoriesTitle}</h2>
          <p className="mt-4 text-lg text-muted-foreground">{h.categoriesText}</p>
          <Link href="/vendors" className={buttonVariants({ className: "mt-7" })}>{h.seeAll} <ArrowRight aria-hidden /></Link>
        </div>
        <ul className="grid gap-x-10 sm:grid-cols-2">
          {categories.map((c) => (
            <li key={c.slug} className="border-b border-input/30">
              <Link href={`/vendors?category=${c.slug}`} className="group flex h-full items-center gap-4 rounded-lg py-4 focus-visible:outline-2 focus-visible:outline-ring">
                <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-champagne text-primary"><CategoryIcon slug={c.slug} className="size-7" strokeWidth={1.4} /></span>
                <span className="flex-1 font-heading text-lg leading-snug">{pick(c.name, locale)}</span>
                <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full border border-input/60 text-primary transition group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground"><ArrowRight className="size-4.5" /></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Featured vendors */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-4xl font-normal">{h.featuredTitle}</h2>
            <Link href="/vendors" className={buttonVariants({ variant: "outline" })}>{h.seeAll} <ArrowRight aria-hidden /></Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((v) => (
              <VendorCard key={v._id} v={v} category={categories.find((c) => c.slug === v.category)} locale={locale} t={t} />
            ))}
          </div>
        </section>
      )}

      {/* Closing call to action, with what it costs */}
      <section className="border-y border-input/20 bg-card">
        <div className="mx-auto max-w-5xl px-4 py-20 text-center sm:px-6">
          <h2 className="text-4xl font-normal leading-tight">{h.ctaTitle}</h2>
          <p className="mt-4 text-lg text-muted-foreground">{h.ctaText}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href={createHref} className={buttonVariants({ size: "lg" })}>{h.ctaButton} <ArrowRight aria-hidden /></Link>
            <Link href="/pricing" className={buttonVariants({ variant: "outline", size: "lg" })}>{h.pricingLink}</Link>
          </div>
          <p className="mt-8">{fmt(h.pricingTeaser, { free: PLANS.free.limit, from: PLANS.p100.price })}</p>
          <p className="mt-1 text-muted-foreground">{t.pricing.subtitle}</p>
        </div>
      </section>

      {/* For business */}
      <section className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
        <div className="grid items-end gap-10 overflow-hidden rounded-3xl bg-terracotta px-7 text-white md:grid-cols-[1fr_15rem] md:px-14">
          <div className="py-12 max-md:pb-0 md:self-center">
            <h2 className="text-4xl font-normal leading-tight">{h.businessTitle}</h2>
            <p className="mb-7 mt-3 max-w-2xl text-lg text-white/95">{h.businessText}</p>
            <BusinessButton size="lg" className="bg-[#faf5ec] text-[#14291f] hover:bg-white">{t.business.title}</BusinessButton>
          </div>
          <Image src="/photos/corporate.webp" alt="" width={230} height={288} className="mx-auto w-44 rounded-t-full md:mt-10 md:w-full" />
        </div>
      </section>
    </>
  );
}
