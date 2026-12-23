import { ArrowLeft, Heart } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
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
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10">
      <Link href="/dashboard" className={buttonVariants({ variant: "ghost", className: "-ml-4 px-4 text-muted-foreground" })}><ArrowLeft aria-hidden /> {t.dash.title}</Link>
      <h1 className="mb-8 mt-2 text-4xl font-semibold">{t.favorites.title}</h1>
      {vendors.length === 0 ? (
        <Empty><EmptyHeader><EmptyMedia variant="icon"><Heart aria-hidden /></EmptyMedia><EmptyDescription>{t.favorites.empty}</EmptyDescription></EmptyHeader></Empty>
      ) : (
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {vendors.map((v) => <VendorCard key={v._id} v={v} category={categories.find((c) => c.slug === v.category)} locale={locale} t={t} />)}
        </div>
      )}
    </div>
  );
}
