import Link from "next/link";
import { CITIES, pick, type Locale } from "@/lib/config";
import { fmt, type Dict } from "@/lib/i18n";
import type { CategoryDoc, VendorDoc } from "@/lib/dataService";

export function priceRange(v: Pick<VendorDoc, "priceFrom" | "priceTo">, t: Dict) {
  if (v.priceFrom != null && v.priceTo != null && v.priceTo > v.priceFrom)
    return fmt(t.common.range, { from: v.priceFrom.toLocaleString("en-US"), to: v.priceTo.toLocaleString("en-US") });
  if (v.priceFrom != null) return fmt(t.common.from, { n: v.priceFrom.toLocaleString("en-US") });
  return null;
}

export function VendorCard({ v, category, locale, t }: { v: VendorDoc; category?: CategoryDoc; locale: Locale; t: Dict }) {
  const city = CITIES.find((c) => c.id === v.city);
  const price = priceRange(v, t);
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <Link href={`/vendors/${v._id}`} className="relative block aspect-[4/3] bg-gradient-to-br from-champagne to-muted">
        {v.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={v.coverUrl} alt={v.name} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full items-center justify-center text-5xl opacity-70">{category?.icon ?? "✨"}</div>
        )}
        {v.featured && (
          <span className="absolute left-3 top-3 rounded-full bg-gold px-2.5 py-0.5 text-xs font-semibold text-white shadow">★ {t.catalog.featured}</span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xs text-muted-foreground">
          {category ? `${category.icon} ${pick(category.name, locale)}` : v.category} · {city ? pick(city.name, locale) : v.city}
        </p>
        <h3 className="font-heading text-lg font-semibold leading-tight">
          <Link href={`/vendors/${v._id}`} className="hover:text-primary">{v.name}</Link>
        </h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">{pick(v.short, locale)}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-sm">
          {price && <span className="font-semibold text-primary">{price}</span>}
          {v.ratingCount > 0 && (
            <span className="text-muted-foreground">
              <span className="text-gold">★</span> {v.ratingAvg.toFixed(1)} ({v.ratingCount})
            </span>
          )}
        </div>
        <Link
          href={`/vendors/${v._id}`}
          className="mt-2 inline-flex h-9 items-center justify-center rounded-full border border-primary/30 text-sm font-medium text-primary transition group-hover:bg-primary group-hover:text-primary-foreground"
        >
          {t.catalog.details}
        </Link>
      </div>
    </article>
  );
}
