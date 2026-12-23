import { Card } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { ExternalLink, Star } from "lucide-react";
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
    <div className="mx-auto max-w-4xl space-y-7 px-4 py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl font-semibold">{p.title}</h1>
        {v && <Link href={`/vendors/${v._id}`} className={buttonVariants({ variant: "outline" })}>{p.view} <ExternalLink aria-hidden /></Link>}
      </div>
      <Alert role="status" className={banner[0]}>{banner[1]}</Alert>

      {v && (
        <Card className="gap-5 border-2 border-gold/60 bg-gradient-to-r from-champagne to-card px-(--card-spacing) sm:flex-row sm:items-center">
          <div className="flex-1">
            <p className="flex items-center gap-2 text-xl font-semibold"><Star aria-hidden className="size-5 fill-gold text-gold" /> {p.featuredTitle}</p>
            <p className="mt-1 text-muted-foreground">
              {v.featured ? p.featuredActive : v.featuredRequested ? p.featuredRequested : fmt(p.featuredText, { n: LISTING.featured.pricePerMonth })}
            </p>
          </div>
          {!v.featured && <FeaturedRequest requested={!!v.featuredRequested} />}
        </Card>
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
