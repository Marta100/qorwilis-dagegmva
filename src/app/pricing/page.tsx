import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { PricingCards } from "@/components/pricing-cards";
import { buttonVariants } from "@/components/ui/button";

export default async function PricingPage() {
  const { t } = await getI18n();
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-center text-4xl font-semibold">{t.pricing.title}</h1>
      <p className="mb-2 mt-2 text-center text-muted-foreground">{t.pricing.subtitle}</p>
      <p className="mb-8 text-center text-sm text-muted-foreground">{t.pricing.perLinkNote}</p>
      <PricingCards
        t={t}
        renderAction={() => (
          <Link href="/register" className={buttonVariants({ className: "w-full" })}>
            {t.plan.choose}
          </Link>
        )}
      />
    </div>
  );
}
