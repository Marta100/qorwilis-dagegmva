import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getUser, getVendorsByIds, listCategories } from "@/lib/dataService";
import { getI18n } from "@/lib/i18n/server";
import { VendorCard } from "@/components/vendor-card";

export default async function FavoritesPage() {
  const s = await requireRole("host");
  const [{ t, locale }, user, categories] = await Promise.all([getI18n(), getUser(s.userId), listCategories()]);
  const vendors = (await getVendorsByIds(user?.favorites ?? [])).filter((v) => v.status === "approved");
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link href="/dashboard" className="text-sm text-muted-foreground hover:text-primary">← {t.dash.title}</Link>
      <h1 className="mb-6 mt-2 text-3xl font-semibold">♡ {t.favorites.title}</h1>
      {vendors.length === 0 ? (
        <p className="py-12 text-center text-muted-foreground">{t.favorites.empty}</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {vendors.map((v) => <VendorCard key={v._id} v={v} category={categories.find((c) => c.slug === v.category)} locale={locale} t={t} />)}
        </div>
      )}
    </div>
  );
}
