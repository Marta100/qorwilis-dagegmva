import { Star } from "lucide-react";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { LISTING } from "@/lib/config";
import { getVendorByOwner, listCategories } from "@/lib/dataService";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { FeaturedRequest, VendorForm } from "@/components/vendor-form";
import { buttonVariants } from "@/components/ui/button";

export default async function VendorPanelPage() {
  const s = await requireRole("vendor");
  const [{ t }, categories, v] = await Promise.all([getI18n(), listCategories(), getVendorByOwner(s.userId)]);
  const p = t.vendorPanel;
  const status = v?.status ?? "draft";
  const banner = {
    draft: ["border-gold bg-amber-soft", p.statusDraft],
    pending: ["border-gold bg-amber-soft", p.statusPending],
    approved: ["border-sage/50 bg-sage-soft", p.statusApproved],
    rejected: ["border-terracotta/50 bg-terracotta-soft", fmt(p.statusRejected, { reason: v?.rejectReason || "—" })],
  }[status];

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">{p.title}</h1>
        {v && <Link href={`/vendors/${v._id}`} className={buttonVariants({ variant: "outline", className: "rounded-full" })}>{p.view} ↗</Link>}
      </div>
      <p className={`rounded-2xl border p-4 text-sm ${banner[0]}`}>{banner[1]}</p>

      {v && (
        <section className="flex flex-col gap-3 rounded-2xl border-2 border-gold/60 bg-gradient-to-r from-champagne to-card p-5 sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="flex items-center gap-1.5 font-semibold"><Star aria-hidden className="size-4 fill-gold text-gold" /> {p.featuredTitle}</p>
            <p className="text-sm text-muted-foreground">
              {v.featured ? p.featuredActive : v.featuredRequested ? p.featuredRequested : fmt(p.featuredText, { n: LISTING.featured.pricePerMonth })}
            </p>
          </div>
          {!v.featured && <FeaturedRequest requested={!!v.featuredRequested} />}
        </section>
      )}

      <VendorForm
        categories={categories.map(({ slug, icon, name }) => ({ slug, icon, name }))}
        initial={{
          name: v?.name ?? s.name,
          category: v?.category ?? "",
          city: v?.city ?? "",
          priceFrom: v?.priceFrom ?? "",
          priceTo: v?.priceTo ?? "",
          capacity: v?.capacity ?? "",
          phone: v?.phone ?? "",
          whatsapp: v?.whatsapp ?? "",
          viber: v?.viber ?? "",
          instagram: v?.instagram ?? "",
          website: v?.website ?? "",
          facebook: v?.facebook ?? "",
          address: v?.address ?? "",
          mapUrl: v?.mapUrl ?? "",
          shortKa: v?.short?.ka ?? "",
          shortEn: v?.short?.en ?? "",
          descKa: v?.description?.ka ?? "",
          descEn: v?.description?.en ?? "",
          coverUrl: v?.coverUrl ?? "",
          photos: v?.photos ?? [],
          services: v?.services ?? [],
        }}
      />
    </div>
  );
}
