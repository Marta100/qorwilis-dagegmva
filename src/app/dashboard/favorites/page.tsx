import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/data";
import { getI18n } from "@/lib/i18n/server";
import { getCategories } from "@/lib/queries";
import { VendorCard } from "@/components/vendor-card";
import { buttonVariants } from "@/components/ui/button";

export default async function FavoritesPage() {
  const s = await requireRole("couple");
  const db = await getDb();
  const [{ t, locale }, user, categories] = await Promise.all([getI18n(), db.users.findById(s.userId), getCategories()]);
  const vendors = await db.vendors.find({ _id: { $in: user?.favorites ?? [] }, status: "approved" });
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold">{t.favorites.title}</h1>
      {vendors.length === 0 ? (
        <div className="space-y-3">
          <p className="text-muted-foreground">{t.favorites.empty}</p>
          <Link href="/vendors" className={buttonVariants()}>{t.nav.catalog}</Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {vendors.map((v) => (
            <VendorCard key={v._id} v={v} category={catBySlug.get(v.category)} locale={locale} t={t} />
          ))}
        </div>
      )}
    </div>
  );
}
