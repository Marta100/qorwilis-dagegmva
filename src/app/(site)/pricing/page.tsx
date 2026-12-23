import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { PlanBasics, PricingCards } from "@/components/pricing-cards";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "ფასები" };

export default async function PricingPage() {
  const { t } = await getI18n();
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
      <h1 className="text-center text-4xl font-semibold">{t.pricing.title}</h1>
      <p className="mt-4 text-center text-lg text-muted-foreground">{t.pricing.subtitle}</p>
      <p className="mb-10 mt-2 text-center text-muted-foreground">{t.pricing.countNote}</p>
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
  );
}
