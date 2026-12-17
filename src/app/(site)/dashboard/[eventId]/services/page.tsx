import { Phone, Plus } from "lucide-react";
import Link from "next/link";
import { getVendorsByIds, listCategories } from "@/lib/dataService";
import { loadHostEvent } from "@/lib/host";
import { getI18n } from "@/lib/i18n/server";
import { ServiceItem } from "@/components/dashboard-actions";
import { priceRange } from "@/components/vendor-card";
import { pick } from "@/lib/config";
import { buttonVariants } from "@/components/ui/button";

export default async function ServicesPage({ params }: PageProps<"/dashboard/[eventId]/services">) {
  const { eventId } = await params;
  const { event } = await loadHostEvent(eventId);
  const [{ t, locale }, vendors, categories] = await Promise.all([getI18n(), getVendorsByIds(event.selectedVendors), listCategories()]);
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">{t.services.title}</h2>
          <p className="text-sm text-muted-foreground">{t.services.subtitle}</p>
        </div>
        <Link href="/vendors" className={buttonVariants({ className: "h-11 rounded-full px-5" })}><Plus aria-hidden className="size-4" /> {t.services.browse}</Link>
      </div>
      {vendors.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">{t.services.empty}</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {vendors.map((v) => {
            const c = categories.find((x) => x.slug === v.category);
            return (
              <ServiceItem key={v._id} eventId={eventId} vendorId={v._id} name={v.name}>
                {v.coverUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={v.coverUrl} alt="" className="size-20 shrink-0 rounded-lg object-cover" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground">{c ? pick(c.name, locale) : v.category}</p>
                  <Link href={`/vendors/${v._id}`} className="font-medium hover:text-primary">{v.name}</Link>
                  <p className="text-sm text-primary">{priceRange(v, t)}</p>
                  {v.phone && <a href={`tel:${v.phone.replace(/\s/g, "")}`} className="inline-block py-1 text-sm text-muted-foreground"><Phone aria-hidden className="mr-1 inline size-3.5" />{v.phone}</a>}
                </div>
              </ServiceItem>
            );
          })}
        </ul>
      )}
    </section>
  );
}
