import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { getDb } from "@/lib/data";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { getCategories } from "@/lib/queries";
import { VendorForm } from "@/components/vendor-form";
import { buttonVariants } from "@/components/ui/button";

export default async function VendorPanelPage() {
  const s = await requireRole("vendor");
  const db = await getDb();
  const [{ t }, categories, v] = await Promise.all([getI18n(), getCategories(), db.vendors.findOne({ owner: s.userId })]);
  const status = v?.status ?? "draft";
  const banner = {
    draft: ["border-gold bg-accent", t.vendorPanel.statusDraft],
    pending: ["border-gold bg-accent", t.vendorPanel.statusPending],
    approved: ["border-green-300 bg-green-50", t.vendorPanel.statusApproved],
    rejected: ["border-destructive/40 bg-destructive/5", fmt(t.vendorPanel.statusRejected, { reason: v?.rejectReason || "—" })],
  }[status];

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">{t.vendorPanel.title}</h1>
        {v && (
          <Link href={`/vendors/${v._id}`} className={buttonVariants({ variant: "outline" })}>{t.vendorPanel.view}</Link>
        )}
      </div>
      <p className={`rounded-xl border p-4 text-sm ${banner[0]}`}>{banner[1]}</p>
      <VendorForm
        categories={categories}
        initial={{
          name: v?.name ?? s.name,
          category: v?.category ?? "",
          city: v?.city ?? "",
          priceFrom: v?.priceFrom ?? "",
          capacity: v?.capacity ?? "",
          phone: v?.phone ?? "",
          whatsapp: v?.whatsapp ?? "",
          viber: v?.viber ?? "",
          address: v?.address ?? "",
          mapUrl: v?.mapUrl ?? "",
          descKa: v?.description?.ka ?? "",
          descEn: v?.description?.en ?? "",
          descRu: v?.description?.ru ?? "",
          photos: v?.photos ?? [],
        }}
      />
    </div>
  );
}
