import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { CategoryIcon } from "@/components/category-icon";
import { Star } from "lucide-react";
import { CITIES, pick, type Locale } from "@/lib/config";
import { fmt, type Dict } from "@/lib/i18n";
import type { CategoryDoc, VendorDoc } from "@/lib/dataService";

/** "55–90 ₾ / სტუმარი": a venue's per-head price must not read like a dress shop's per-item price. */
export function priceRange(v: Pick<VendorDoc, "priceFrom" | "priceTo"> & { category?: string }, t: Dict) {
  const units: Record<string, string> = t.catalog.units;
  const unit = v.category && units[v.category] ? ` / ${units[v.category]}` : "";
  if (v.priceFrom != null && v.priceTo != null && v.priceTo > v.priceFrom)
    return fmt(t.common.range, { from: v.priceFrom.toLocaleString("en-US"), to: v.priceTo.toLocaleString("en-US") }) + unit;
  if (v.priceFrom != null) return fmt(t.common.from, { n: v.priceFrom.toLocaleString("en-US") }) + unit;
  return null;
}

export function VendorCard({ v, category, locale, t }: { v: VendorDoc; category?: CategoryDoc; locale: Locale; t: Dict }) {
  const city = CITIES.find((c) => c.id === v.city);
  const price = priceRange(v, t);
  return (
    // One link per card (stretched over the whole card from the title): one tab stop, the whole card clickable.
    <Card className="group relative gap-0 overflow-hidden py-0 transition hover:-translate-y-0.5 hover:shadow-md has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/60">
      <div className="relative aspect-[4/3] bg-gradient-to-br from-champagne to-muted">
        {v.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={v.coverUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full items-center justify-center text-primary/40"><CategoryIcon slug={category?.slug} className="size-16" strokeWidth={1.25} /></div>
        )}
        {v.featured && (
          <Badge variant="gold" className="absolute left-4 top-4 shadow-sm">{t.catalog.featured}</Badge>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-6">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CategoryIcon slug={category?.slug ?? v.category} className="size-5 shrink-0" />
          {category ? pick(category.name, locale) : v.category} · {city ? pick(city.name, locale) : v.city}
        </p>
        <h3 className="font-heading text-2xl font-semibold leading-tight">
          <Link href={`/vendors/${v._id}`} className="outline-none after:absolute after:inset-0 hover:text-primary">{v.name}</Link>
        </h3>
        <p className="line-clamp-2 text-muted-foreground">{pick(v.short, locale)}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
          {price && <span className="text-lg font-semibold text-primary">{price}</span>}
          {v.ratingCount > 0 && (
            <span className="text-muted-foreground">
              <Star aria-hidden className="inline size-4.5 align-[-3px] fill-gold text-gold" /> {v.ratingAvg.toFixed(1)} ({v.ratingCount})
            </span>
          )}
        </div>
        <span
          aria-hidden
          className={cn(buttonVariants({ variant: "outline" }), "mt-2 border-primary/30 text-primary group-hover:bg-primary group-hover:text-primary-foreground max-sm:hidden")}
        >
          {t.catalog.details}
        </span>
      </div>
    </Card>
  );
}
