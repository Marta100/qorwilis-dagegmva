import { PageBand } from "@/components/page-band";
import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Search, X } from "lucide-react";
import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import { CITIES, pick } from "@/lib/config";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { listCategories, searchVendors } from "@/lib/dataService";
import { VendorCard } from "@/components/vendor-card";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Button, buttonVariants } from "@/components/ui/button";
import { FilterPanel } from "@/components/filter-panel";

export async function generateMetadata() {
  return { title: (await getI18n()).t.nav.vendors };
}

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
    <>
    <PageBand title={activeCat ? pick(activeCat.name, locale) : t.catalog.title}><p>{t.catalog.subtitle}</p></PageBand>
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-8 sm:px-6">
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0">
        {chipSlugs.map((slug) => {
          const c = slug ? catBySlug.get(slug) : undefined;
          const active = filters.category === slug;
          return (
            <Link
              key={slug ?? "all"}
              href={chipHref(slug)}
              aria-current={active ? "page" : undefined}
              className={buttonVariants({ variant: active ? "default" : "outline", className: "max-w-none px-5 whitespace-nowrap" })}
            >
              <CategoryIcon slug={slug} />
              {c ? pick(c.name, locale) : t.catalog.allCategories}
            </Link>
          );
        })}
      </div>

      <Card className="my-8"><CardContent><form className="grid gap-4" method="get">
        {filters.category && <Input type="hidden" name="category" value={filters.category} />}
        <InputGroup><InputGroupAddon><Search aria-hidden /></InputGroupAddon><InputGroupInput name="q" type="search" defaultValue={filters.q} placeholder={t.catalog.searchPlaceholder} aria-label={t.catalog.searchLabel} /></InputGroup>
        <FilterPanel label={t.catalog.filters} count={extraFilters} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.1fr_1.1fr_1fr_auto]">
          <NativeSelect name="city" defaultValue={filters.city ?? ""} aria-label={t.catalog.city}>
            <NativeSelectOption value="">{t.catalog.anyCity}</NativeSelectOption>
            {CITIES.map((c) => (
              <NativeSelectOption key={c.id} value={c.id}>{pick(c.name, locale)}</NativeSelectOption>
            ))}
          </NativeSelect>
          <div className="flex gap-2">
            <Input name="minPrice" type="number" inputMode="numeric" min={0} defaultValue={filters.minPrice} placeholder={t.catalog.priceMin} aria-label={t.catalog.priceMin} />
            <Input name="maxPrice" type="number" inputMode="numeric" min={0} defaultValue={filters.maxPrice} placeholder={t.catalog.priceMax} aria-label={t.catalog.priceMax} />
          </div>
          <Input name="guests" type="number" inputMode="numeric" min={0} defaultValue={filters.guests} placeholder={t.catalog.guests} aria-label={t.catalog.guests} />
          <div className="flex gap-2">
            <Button type="submit" className="flex-1">{t.catalog.apply}</Button>
            <Link href="/vendors" className={buttonVariants({ variant: "ghost" })}>{t.common.reset}</Link>
          </div>
        </FilterPanel>
      </form></CardContent></Card>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-medium text-muted-foreground">{fmt(t.catalog.results, { n: vendors.length })}</h2>
        {activeCat && (
          <Link href={chipHref()} aria-label={`${t.catalog.clearFilter}: ${pick(activeCat.name, locale)}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
            {pick(activeCat.name, locale)} <X aria-hidden className="size-5" />
          </Link>
        )}
      </div>
      {vendors.length === 0 ? (
        <Empty><EmptyHeader><EmptyMedia variant="icon"><Search aria-hidden /></EmptyMedia><EmptyDescription>{t.catalog.empty}</EmptyDescription></EmptyHeader></Empty>
      ) : (
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {vendors.map((v) => (
            <VendorCard key={v._id} v={v} category={catBySlug.get(v.category)} locale={locale} t={t} />
          ))}
        </div>
      )}
    </div>
    </>
  );
}
