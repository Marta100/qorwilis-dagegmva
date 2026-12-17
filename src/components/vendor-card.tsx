import Link from "next/link";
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
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/60">
      <div className="relative aspect-[16/9] bg-gradient-to-br from-champagne to-muted sm:aspect-[4/3]">
        {v.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={v.coverUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full items-center justify-center text-primary/40"><CategoryIcon slug={category?.slug} className="size-12" strokeWidth={1.25} /></div>
        )}
        {v.featured && (
          <span className="absolute left-3 top-3 rounded-full border border-gold bg-card/95 px-2.5 py-0.5 text-xs font-semibold text-foreground shadow-sm">{t.catalog.featured}</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <CategoryIcon slug={category?.slug ?? v.category} className="size-4 shrink-0" />
          {category ? pick(category.name, locale) : v.category} · {city ? pick(city.name, locale) : v.city}
        </p>
        <h3 className="font-heading text-lg font-semibold leading-tight">
          <Link href={`/vendors/${v._id}`} className="outline-none after:absolute after:inset-0 hover:text-primary">{v.name}</Link>
        </h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">{pick(v.short, locale)}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-sm">
          {price && <span className="font-semibold text-primary">{price}</span>}
          {v.ratingCount > 0 && (
            <span className="text-muted-foreground">
              <Star aria-hidden className="inline size-3.5 fill-gold text-gold" /> {v.ratingAvg.toFixed(1)} ({v.ratingCount})
            </span>
          )}
        </div>
        <span
          aria-hidden
          className="mt-2 hidden h-11 items-center sm:inline-flex justify-center rounded-full border border-primary/30 text-sm font-medium text-primary transition group-hover:bg-primary group-hover:text-primary-foreground"
        >
          {t.catalog.details}
        </span>
      </div>
    </article>
  );
}
