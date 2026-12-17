import { X } from "lucide-react";
import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import { CITIES, pick } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { listCategories, searchVendors } from "@/lib/dataService";
import { VendorCard } from "@/components/vendor-card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Button, buttonVariants } from "@/components/ui/button";
import { FilterPanel } from "@/components/filter-panel";
import { cn } from "@/lib/utils";

export const metadata = { title: "მომსახურებები" };

function num(v: unknown) {
  const n = typeof v === "string" && v !== "" ? Number(v) : NaN;
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export default async function VendorsPage({ searchParams }: PageProps<"/vendors">) {
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const filters = {
    category: str("category") || undefined,
    city: str("city") || undefined,
    q: str("q")?.trim() || undefined,
    minPrice: num(sp.minPrice),
    maxPrice: num(sp.maxPrice),
    guests: num(sp.guests),
  };
  const [{ t, locale }, categories, vendors] = await Promise.all([getI18n(), listCategories(), searchVendors(filters)]);
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));
  const activeCat = filters.category ? catBySlug.get(filters.category) : undefined;
  const extraFilters = [filters.city, filters.minPrice, filters.maxPrice, filters.guests].filter((x) => x !== undefined).length;
  // The chosen category comes first so it is visible on a phone without scrolling the chip row.
  const chipSlugs = [undefined, ...categories.map((c) => c.slug)];
  if (activeCat) chipSlugs.sort((a, b) => Number(b === activeCat.slug) - Number(a === activeCat.slug));

  // Category chips keep the other filters.
  const chipHref = (slug?: string) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) if (v !== undefined && k !== "category") p.set(k, String(v));
    if (slug) p.set("category", slug);
    const s = p.toString();
    return s ? `/vendors?${s}` : "/vendors";
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-semibold md:text-4xl">{activeCat ? pick(activeCat.name, locale) : t.catalog.title}</h1>
      <p className="mt-2 text-muted-foreground">{t.catalog.subtitle}</p>

      <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-2">
        {chipSlugs.map((slug) => {
          const c = slug ? catBySlug.get(slug) : undefined;
          const active = filters.category === slug;
          return (
            <Link
              key={slug ?? "all"}
              href={chipHref(slug)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-sm transition",
                active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-gold",
              )}
            >
              <CategoryIcon slug={slug} className="size-4" />
              {c ? pick(c.name, locale) : t.catalog.allCategories}
            </Link>
          );
        })}
      </div>

      <form className="my-6 grid gap-3 rounded-2xl border bg-card p-4 shadow-sm md:grid-cols-[2fr_4fr]" method="get">
        {filters.category && <input type="hidden" name="category" value={filters.category} />}
        <Input name="q" type="search" defaultValue={filters.q} placeholder={t.catalog.searchPlaceholder} aria-label={t.catalog.searchLabel} className="h-11" />
        <FilterPanel label={t.catalog.filters} count={extraFilters} className="grid gap-3 sm:grid-cols-2 md:grid-cols-[1fr_1.4fr_1fr_auto]">
          <NativeSelect name="city" defaultValue={filters.city ?? ""} aria-label={t.catalog.city} className="h-11">
            <option value="">{t.catalog.anyCity}</option>
            {CITIES.map((c) => (
              <option key={c.id} value={c.id}>{pick(c.name, locale)}</option>
            ))}
          </NativeSelect>
          <div className="flex gap-2">
            <Input name="minPrice" type="number" inputMode="numeric" min={0} defaultValue={filters.minPrice} placeholder={t.catalog.priceMin} className="h-11" aria-label={t.catalog.priceMin} />
            <Input name="maxPrice" type="number" inputMode="numeric" min={0} defaultValue={filters.maxPrice} placeholder={t.catalog.priceMax} className="h-11" aria-label={t.catalog.priceMax} />
          </div>
          <Input name="guests" type="number" inputMode="numeric" min={0} defaultValue={filters.guests} placeholder={t.catalog.guests} className="h-11" aria-label={t.catalog.guests} />
          <div className="flex gap-2">
            <Button type="submit" className="h-11 flex-1 rounded-full px-5">{t.catalog.apply}</Button>
            <Link href="/vendors" className={buttonVariants({ variant: "ghost", className: "h-11" })}>{t.common.reset}</Link>
          </div>
        </FilterPanel>
      </form>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2 className="text-base font-medium text-muted-foreground">{fmt(t.catalog.results, { n: vendors.length })}</h2>
        {activeCat && (
          <Link href={chipHref()} aria-label={`${t.catalog.clearFilter}: ${pick(activeCat.name, locale)}`} className="flex h-11 items-center gap-1.5 rounded-full border bg-card px-4 text-sm hover:border-gold">
            {pick(activeCat.name, locale)} <X aria-hidden className="size-4" />
          </Link>
        )}
      </div>
      {vendors.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">{t.catalog.empty}</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {vendors.map((v) => (
            <VendorCard key={v._id} v={v} category={catBySlug.get(v.category)} locale={locale} t={t} />
          ))}
        </div>
      )}
    </div>
  );
}
