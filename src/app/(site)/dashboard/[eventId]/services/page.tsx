import { Card, CardContent } from "@/components/ui/card";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from "@/components/ui/empty";
import { Phone, Plus, Store } from "lucide-react";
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
    <Card><CardContent className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">{t.services.title}</h2>
          <p className="text-muted-foreground">{t.services.subtitle}</p>
        </div>
        <Link href="/vendors" className={buttonVariants()}><Plus aria-hidden className="size-5" /> {t.services.browse}</Link>
      </div>
      {vendors.length === 0 ? (
        <Empty><EmptyHeader><EmptyMedia variant="icon"><Store aria-hidden /></EmptyMedia><EmptyDescription>{t.services.empty}</EmptyDescription></EmptyHeader></Empty>
      ) : (
        <ul className="grid gap-5 lg:grid-cols-2">
          {vendors.map((v) => {
            const c = categories.find((x) => x.slug === v.category);
            return (
              <ServiceItem key={v._id} eventId={eventId} vendorId={v._id} name={v.name}>
                {v.coverUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={v.coverUrl} alt="" className="size-20 shrink-0 sm:size-28 rounded-xl object-cover" />
                )}
                <div className="min-w-32 flex-1">
                  <p className="text-sm text-muted-foreground">{c ? pick(c.name, locale) : v.category}</p>
                  <Link href={`/vendors/${v._id}`} className="text-xl font-semibold hover:text-primary">{v.name}</Link>
                  <p className="text-primary">{priceRange(v, t)}</p>
                  {v.phone && <a href={`tel:${v.phone.replace(/\s/g, "")}`} className="inline-block py-1 text-sm text-muted-foreground"><Phone aria-hidden className="mr-1 inline size-4.5 align-[-3px]" />{v.phone}</a>}
                </div>
              </ServiceItem>
            );
          })}
        </ul>
      )}
    </CardContent></Card>
  );
}
