import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { PageBand } from "@/components/page-band";
import { PlanBasics, PricingCards } from "@/components/pricing-cards";
import { buttonVariants } from "@/components/ui/button";

export async function generateMetadata() {
  return { title: (await getI18n()).t.nav.pricing };
}

export default async function PricingPage() {
  const { t } = await getI18n();
  return (
    <>
    <PageBand title={t.pricing.title}>
      <p>{t.pricing.subtitle}</p>
      <p>{t.pricing.countNote}</p>
    </PageBand>
    <div className="mx-auto max-w-7xl px-4 pb-6 pt-10 sm:px-6">
      <PlanBasics t={t} />
      <PricingCards
        t={t}
        renderAction={(id) => (
          <Link href="/register" className={buttonVariants({ variant: id === "p100" ? "default" : "outline", className: "w-full" })}>
            {id === "free" ? t.pricing.start : t.pricing.choose}
          </Link>
        )}
      />
      <p className="mt-10 text-center text-sm text-muted-foreground">{t.pricing.payNote}</p>
    </div>
    </>
  );
}
