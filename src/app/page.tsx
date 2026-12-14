import Link from "next/link";
import { PLANS, pick } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { getCategories } from "@/lib/queries";
import { buttonVariants } from "@/components/ui/button";
import { PricingCards } from "@/components/pricing-cards";

export default async function Home() {
  const [{ t, locale }, categories] = await Promise.all([getI18n(), getCategories()]);
  return (
    <>
      <section className="relative overflow-hidden border-b bg-gradient-to-b from-accent/60 to-background">
        <div className="mx-auto max-w-4xl px-4 py-20 text-center md:py-28">
          <p className="mb-4 text-sm uppercase tracking-[0.3em] text-gold">❦ ❦ ❦</p>
          <h1 className="text-4xl font-semibold leading-tight md:text-6xl">{t.home.heroTitle}</h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">{t.home.heroText}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/register" className={buttonVariants({ className: "h-11 px-6 text-base" })}>
              {t.home.ctaInvite}
            </Link>
            <Link href="/vendors" className={buttonVariants({ variant: "outline", className: "h-11 px-6 text-base" })}>
              {t.home.ctaCatalog}
            </Link>
          </div>
          <p className="mt-6 text-sm text-muted-foreground">{fmt(t.home.freeNote, { n: PLANS.free.limit })}</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="mb-8 text-center text-3xl font-semibold">{t.home.categoriesTitle}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((c) => (
            <Link
              key={c.slug}
              href={`/vendors?category=${c.slug}`}
              className="flex flex-col items-center gap-2 rounded-xl border bg-card p-5 text-center transition hover:border-gold hover:shadow-sm"
            >
              <span className="text-3xl">{c.icon}</span>
              <span className="text-sm font-medium">{pick(c.name, locale)}</span>
            </Link>
          ))}
        </div>
      </section>

      <section id="invitations" className="border-y bg-muted/40">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="mb-10 text-center text-3xl font-semibold">{t.home.featuresTitle}</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              ["💌", t.home.f1Title, t.home.f1Text],
              ["🏺", t.home.f2Title, t.home.f2Text],
              ["🕯️", t.home.f3Title, t.home.f3Text],
            ].map(([icon, title, text]) => (
              <div key={title} className="rounded-xl border bg-card p-6">
                <div className="mb-3 text-3xl">{icon}</div>
                <h3 className="mb-2 text-xl font-semibold">{title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-semibold">{t.pricing.title}</h2>
        <p className="mb-8 mt-2 text-center text-muted-foreground">{t.pricing.subtitle}</p>
        <PricingCards t={t} />
      </section>
    </>
  );
}
