import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { ArrowLeft, Globe, MapPin, Phone, Plus, Star } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CITIES, EVENT_ICONS, pick } from "@/lib/config";
import { getSession } from "@/lib/auth";
import { getUser, getVendor, isId, listCategories, listEvents, listReviews } from "@/lib/dataService";
import { fmt, formatDate } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AddToEvent, FavoriteButton, ReviewForm } from "@/components/vendor-actions";
import { priceRange } from "@/components/vendor-card";

const digits = (s?: string) => (s ?? "").replace(/\D/g, "");

export async function generateMetadata({ params }: PageProps<"/vendors/[id]">): Promise<Metadata> {
  const { id } = await params;
  const [v, { locale }] = await Promise.all([isId(id) ? getVendor(id) : null, getI18n()]);
  if (!v || v.status !== "approved") return {};
  return { title: v.name, description: pick(v.description, locale).slice(0, 160), openGraph: v.coverUrl ? { images: [v.coverUrl] } : undefined };
}

export default async function VendorPage({ params }: PageProps<"/vendors/[id]">) {
  const { id } = await params;
  if (!isId(id)) notFound();
  const [{ t, locale }, session, v] = await Promise.all([getI18n(), getSession(), getVendor(id)]);
  if (!v) notFound();
  const isOwner = !!session && (session.role === "admin" || v.owner === session.userId);
  if (v.status !== "approved" && !isOwner) notFound();

  const isHost = session?.role === "host";
  const [categories, reviews, me, events] = await Promise.all([
    listCategories(),
    listReviews(id),
    isHost ? getUser(session.userId) : null,
    isHost ? listEvents(session.userId) : [],
  ]);
  const category = categories.find((c) => c.slug === v.category);
  const city = CITIES.find((c) => c.id === v.city);
  const price = priceRange(v, t);
  const gallery = [v.coverUrl, ...v.photos].filter((x): x is string => !!x).filter((x, i, a) => a.indexOf(x) === i);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8">
      <Link href={`/vendors?category=${v.category}`} className={buttonVariants({ variant: "ghost", className: "-ml-4 px-4 text-muted-foreground" })}>
        <ArrowLeft aria-hidden /> {category ? pick(category.name, locale) : t.nav.vendors}
      </Link>

      {v.status !== "approved" && <Alert variant="warning" role="status" className="mt-4">{t.vendor.pendingNote}</Alert>}

      {/* Gallery */}
      {gallery.length > 0 && (
        <div className="mt-4 grid grid-cols-4 grid-rows-2 gap-3 overflow-hidden rounded-3xl md:h-[34rem]">
          {gallery.slice(0, 5).map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={src}
              src={src}
              alt={`${v.name} ${i + 1}`}
              className={
                i === 0
                  ? "col-span-4 row-span-2 aspect-[4/3] h-full w-full object-cover md:col-span-2 md:aspect-auto"
                  : "hidden h-full w-full object-cover md:block " + (gallery.length === 2 ? "md:col-span-2 md:row-span-2" : gallery.length === 3 || (gallery.length === 4 && i === 3) ? "md:col-span-2" : "")
              }
            />
          ))}
        </div>
      )}

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-12 lg:grid-cols-[minmax(0,1fr)_26rem]">
        {/* Below lg the column dissolves so the action card can sit right under the header. */}
        <div className="max-lg:contents lg:space-y-14">
          <header className="max-lg:-order-2">
            <p className="text-sm text-muted-foreground">
              {category ? pick(category.name, locale) : v.category} · {city ? pick(city.name, locale) : v.city}
            </p>
            <h1 className="mt-1 text-4xl font-normal">
              {v.name}
              {v.featured && <Badge variant="gold" className="ml-4 align-middle font-sans">{t.catalog.featured}</Badge>}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
              {price && <span className="text-2xl font-semibold text-primary">{price}</span>}
              {v.capacity != null && <span className="text-muted-foreground">{fmt(t.vendor.capacity, { n: v.capacity })}</span>}
              {v.ratingCount > 0 && (
                <span>
                  <Star aria-hidden className="inline size-5 align-[-3px] fill-gold text-gold" /> {v.ratingAvg.toFixed(1)} · {fmt(t.catalog.reviews, { n: v.ratingCount })}
                </span>
              )}
            </div>
            <p className="mt-5 text-xl text-muted-foreground">{pick(v.short, locale)}</p>
          </header>

          {v.services.length > 0 && (
            <section>
              <h2 className="mb-5 text-3xl font-normal">{t.vendor.services}</h2>
              <Card className="gap-0 py-0"><ul className="divide-y">
                {v.services.map((s) => (
                  <li key={s.name} className="flex items-center justify-between gap-4 px-7 py-5 text-lg">
                    <span>{s.name}</span>
                    <span className="whitespace-nowrap font-semibold text-primary">{s.price.toLocaleString("en-US")} ₾</span>
                  </li>
                ))}
              </ul></Card>
            </section>
          )}

          <section>
            <h2 className="mb-5 text-3xl font-normal">{t.vendor.about}</h2>
            <p className="max-w-[70ch] whitespace-pre-line text-lg leading-relaxed">{pick(v.description, locale)}</p>
          </section>

          {gallery.length > 1 && (
            <section>
              <h2 className="mb-5 text-3xl font-normal">{t.vendor.gallery}</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {gallery.map((src, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={src} src={src} alt={`${v.name} ${i + 1}`} loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
                ))}
              </div>
            </section>
          )}

          <section className="space-y-6">
            <h2 className="text-3xl font-normal">{t.vendor.reviews}</h2>
            {reviews.length === 0 && <p className="text-muted-foreground">{t.vendor.noReviews}</p>}
            <ul className="space-y-5">
              {reviews.map((r) => (
                <li key={r._id}><Card><CardContent>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{r.userName}</span>
                    <span className="text-muted-foreground">{formatDate(r.createdAt, locale)}</span>
                  </div>
                  <p role="img" aria-label={`${r.rating}/5`} className="mt-2 flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => <Star key={n} aria-hidden className={cn("size-5", n <= r.rating ? "fill-gold text-gold" : "text-muted-foreground/40")} />)}
                  </p>
                  {r.text && <p className="mt-3 whitespace-pre-line">{r.text}</p>}
                </CardContent></Card></li>
              ))}
            </ul>
            {v.status === "approved" &&
              (isHost ? (
                <ReviewForm vendorId={id} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  <Link href={`/login?next=/vendors/${id}`} className="text-primary underline">{t.nav.login}</Link> — {t.vendor.loginToReview}
                </p>
              ))}
          </section>
        </div>

        {/* Sticky action card */}
        <aside className="max-lg:-order-1 lg:sticky lg:top-24 lg:self-start">
          <Card><CardContent className="space-y-5">
            {isHost ? (
              <AddToEvent
                vendorId={id}
                events={events.map((e) => ({ id: e._id, title: `${EVENT_ICONS[e.type]} ${e.title}`, selected: e.selectedVendors.includes(id) }))}
              />
            ) : (
              <Link href={`/login?next=/vendors/${id}`} className={buttonVariants({ className: "w-full" })}>
                <Plus aria-hidden className="size-5" /> {t.vendor.addToEvent}
              </Link>
            )}
            {isHost && <FavoriteButton vendorId={id} initial={!!me?.favorites.includes(id)} />}

            {(v.phone || v.whatsapp || v.viber || v.website || v.facebook || v.instagram) && <div className="space-y-3 border-t pt-6">
              <p className="font-medium">{t.vendor.contact}</p>
              {v.phone && (
                <a href={`tel:${v.phone.replace(/\s/g, "")}`} className={buttonVariants({ variant: "outline", className: "w-full justify-start" })}>
                  <Phone aria-hidden className="size-5" /> {t.vendor.call} · {v.phone}
                </a>
              )}
              <div className="grid grid-cols-2 gap-3">
                {v.whatsapp && (
                  <a href={`https://wa.me/${digits(v.whatsapp)}`} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
                    {t.vendor.whatsapp}
                  </a>
                )}
                {v.viber && (
                  <a href={`viber://chat?number=%2B${digits(v.viber)}`} className={buttonVariants({ variant: "outline" })}>
                    {t.vendor.viber}
                  </a>
                )}
                {/* Only the links the business filled in; Facebook and Instagram share a row when both exist. */}
                {v.website && (
                  <a href={v.website} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", className: "col-span-2 min-w-0" })}>
                    <Globe aria-hidden className="size-5" /> <span className="truncate">{new URL(v.website).hostname.replace(/^www\./, "")}</span>
                  </a>
                )}
                {v.facebook && (
                  <a href={v.facebook} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", className: cn("h-11", !v.instagram && "col-span-2") })}>
                    {t.vendor.facebook}
                  </a>
                )}
                {v.instagram && (
                  <a href={`https://instagram.com/${encodeURIComponent(v.instagram)}`} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", className: cn("h-11", !v.facebook && "col-span-2") })}>
                    {t.vendor.instagram}
                  </a>
                )}
              </div>
            </div>}

            {(v.address || v.mapUrl) && (
              <div className="space-y-2 border-t pt-6">
                <p className="font-medium">{t.vendor.address}</p>
                {v.address && <p className="text-muted-foreground">{v.address}</p>}
                {v.mapUrl && (
                  <a href={v.mapUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", className: "mt-1" })}>
                    <MapPin aria-hidden className="size-5" /> {t.vendor.map}
                  </a>
                )}
              </div>
            )}
          </CardContent></Card>
        </aside>
      </div>
    </div>
  );
}
