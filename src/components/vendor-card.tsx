import Link from "next/link";
import { CITIES, pick, type Locale } from "@/lib/config";
import { fmt, type Dict } from "@/lib/i18n";
import type { CategoryDTO, VendorDTO } from "@/lib/queries";
import { Badge } from "@/components/ui/badge";

export function VendorCard({
  v,
  category,
  locale,
  t,
}: {
  v: VendorDTO;
  category?: CategoryDTO;
  locale: Locale;
  t: Dict;
}) {
  const city = CITIES.find((c) => c.id === v.city);
  return (
    <Link
      href={`/vendors/${v._id}`}
      className="group overflow-hidden rounded-xl border bg-card transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] bg-gradient-to-br from-accent to-muted">
        {v.photos[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={v.photos[0]} alt={v.name} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full items-center justify-center text-5xl opacity-70">{category?.icon ?? "✨"}</div>
        )}
        {v.isDemo && <Badge className="absolute left-2 top-2" variant="secondary">{t.common.demo}</Badge>}
      </div>
      <div className="space-y-1 p-4">
        <p className="text-xs text-muted-foreground">
          {category ? pick(category.name, locale) : v.category} · {city ? pick(city.name, locale) : v.city}
        </p>
        <h3 className="font-heading text-lg font-semibold leading-tight group-hover:text-primary">{v.name}</h3>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          {v.priceFrom != null && <span className="font-medium">{fmt(t.catalog.fromPrice, { price: v.priceFrom })}</span>}
          {v.capacity != null && <span className="text-muted-foreground">{fmt(t.catalog.upToGuests, { n: v.capacity })}</span>}
          {v.ratingCount > 0 && (
            <span className="text-muted-foreground">
              <span className="text-gold">★</span> {v.ratingAvg.toFixed(1)} ({v.ratingCount})
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
