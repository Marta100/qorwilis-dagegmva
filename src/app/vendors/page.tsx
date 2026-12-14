import Link from "next/link";
import { CITIES, pick } from "@/lib/config";
import { getI18n } from "@/lib/i18n/server";
import { getCategories, num, searchVendors } from "@/lib/queries";
import { VendorCard } from "@/components/vendor-card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Button, buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Catalog" };

export default async function VendorsPage({ searchParams }: PageProps<"/vendors">) {
  const sp = await searchParams;
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const filters = {
    category: str("category"),
    city: str("city"),
    q: str("q")?.trim() || undefined,
    minPrice: num(sp.minPrice),
    maxPrice: num(sp.maxPrice),
    guests: num(sp.guests),
  };
  const [{ t, locale }, categories, vendors] = await Promise.all([
    getI18n(),
    getCategories(),
    searchVendors(filters),
  ]);
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));
  const active = filters.category ? catBySlug.get(filters.category) : undefined;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-semibold">
        {active ? `${active.icon} ${pick(active.name, locale)}` : t.catalog.title}
      </h1>

      <form className="mb-8 grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-7" method="get">
        <Input name="q" defaultValue={filters.q} placeholder={t.catalog.searchPlaceholder} className="lg:col-span-2" />
        <NativeSelect name="category" defaultValue={filters.category ?? ""} aria-label={t.catalog.category}>
          <option value="">{t.catalog.category}: {t.common.all}</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>{pick(c.name, locale)}</option>
          ))}
        </NativeSelect>
        <NativeSelect name="city" defaultValue={filters.city ?? ""} aria-label={t.catalog.city}>
          <option value="">{t.catalog.city}: {t.common.all}</option>
          {CITIES.map((c) => (
            <option key={c.id} value={c.id}>{pick(c.name, locale)}</option>
          ))}
        </NativeSelect>
        <div className="flex gap-2">
          <Input name="minPrice" type="number" min={0} defaultValue={filters.minPrice} placeholder={t.catalog.priceFrom} />
          <Input name="maxPrice" type="number" min={0} defaultValue={filters.maxPrice} placeholder={t.catalog.priceTo} />
        </div>
        <Input name="guests" type="number" min={0} defaultValue={filters.guests} placeholder={t.catalog.capacity} />
        <div className="flex gap-2">
          <Button type="submit" className="flex-1">{t.catalog.filter}</Button>
          <Link href="/vendors" className={buttonVariants({ variant: "ghost" })}>{t.common.reset}</Link>
        </div>
      </form>

      {vendors.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">{t.catalog.noResults}</p>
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
