import { Globe, MapPin, Phone, Plus, Star } from "lucide-react";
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
    <div className="mx-auto max-w-6xl px-4 py-8">
      <Link href={`/vendors?category=${v.category}`} className="inline-flex h-11 items-center text-sm text-muted-foreground hover:text-primary">
        ← {category ? pick(category.name, locale) : t.nav.vendors}
      </Link>

      {v.status !== "approved" && <p className="mt-4 rounded-xl border border-gold bg-amber-soft p-3 text-sm">{t.vendor.pendingNote}</p>}

      {/* Gallery */}
      {gallery.length > 0 && (
        <div className="mt-4 grid grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-3xl md:h-[26rem]">
          {gallery.slice(0, 5).map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={src}
              src={src}
              alt={`${v.name} ${i + 1}`}
              className={
                i === 0
                  ? "col-span-4 row-span-2 aspect-[4/3] h-full w-full object-cover md:col-span-2 md:aspect-auto"
                  : "hidden h-full w-full object-cover md:block " + (gallery.length === 2 ? "md:col-span-2 md:row-span-2" : gallery.length === 3 ? "md:col-span-2" : "")
              }
            />
          ))}
        </div>
      )}

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Below lg the column dissolves so the action card can sit right under the header. */}
        <div className="max-lg:contents lg:space-y-10">
          <header className="max-lg:-order-2">
            <p className="text-sm text-muted-foreground">
              {category ? pick(category.name, locale) : v.category} · {city ? pick(city.name, locale) : v.city}
            </p>
            <h1 className="mt-1 text-3xl font-semibold md:text-4xl">
              {v.name}
              {v.featured && <span className="ml-3 align-middle rounded-full border border-gold bg-card px-2.5 py-0.5 text-xs font-semibold text-foreground">{t.catalog.featured}</span>}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              {price && <span className="text-lg font-semibold text-primary">{price}</span>}
              {v.capacity != null && <span className="text-muted-foreground">{fmt(t.vendor.capacity, { n: v.capacity })}</span>}
              {v.ratingCount > 0 && (
                <span>
                  <Star aria-hidden className="inline size-4 fill-gold text-gold" /> {v.ratingAvg.toFixed(1)} · {fmt(t.catalog.reviews, { n: v.ratingCount })}
                </span>
              )}
            </div>
            <p className="mt-4 text-lg text-muted-foreground">{pick(v.short, locale)}</p>
          </header>

          {v.services.length > 0 && (
            <section>
              <h2 className="mb-3 text-2xl font-semibold">{t.vendor.services}</h2>
              <ul className="divide-y rounded-2xl border bg-card">
                {v.services.map((s) => (
                  <li key={s.name} className="flex items-center justify-between gap-4 px-4 py-3">
                    <span>{s.name}</span>
                    <span className="whitespace-nowrap font-semibold text-primary">{s.price.toLocaleString("en-US")} ₾</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <h2 className="mb-3 text-2xl font-semibold">{t.vendor.about}</h2>
            <p className="whitespace-pre-line leading-relaxed">{pick(v.description, locale)}</p>
          </section>

          {gallery.length > 1 && (
            <section>
              <h2 className="mb-3 text-2xl font-semibold">{t.vendor.gallery}</h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {gallery.map((src, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={src} src={src} alt={`${v.name} ${i + 1}`} loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
                ))}
              </div>
            </section>
          )}

          <section className="space-y-4">
            <h2 className="text-2xl font-semibold">{t.vendor.reviews}</h2>
            {reviews.length === 0 && <p className="text-muted-foreground">{t.vendor.noReviews}</p>}
            <ul className="space-y-3">
              {reviews.map((r) => (
                <li key={r._id} className="rounded-2xl border bg-card p-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{r.userName}</span>
                    <span className="text-muted-foreground">{formatDate(r.createdAt, locale)}</span>
                  </div>
                  <p className="text-gold">
                    {"★".repeat(r.rating)}
                    <span className="text-muted-foreground/30">{"★".repeat(5 - r.rating)}</span>
                  </p>
                  {r.text && <p className="mt-1 whitespace-pre-line text-sm">{r.text}</p>}
                </li>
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
          <div className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
            {isHost ? (
              <AddToEvent
                vendorId={id}
                events={events.map((e) => ({ id: e._id, title: `${EVENT_ICONS[e.type]} ${e.title}`, selected: e.selectedVendors.includes(id) }))}
              />
            ) : (
              <Link href={`/login?next=/vendors/${id}`} className={buttonVariants({ className: "h-11 w-full rounded-full" })}>
                <Plus aria-hidden className="size-4" /> {t.vendor.addToEvent}
              </Link>
            )}
            {isHost && <FavoriteButton vendorId={id} initial={!!me?.favorites.includes(id)} />}

            <div className="space-y-2 border-t pt-4">
              <p className="text-sm font-medium">{t.vendor.contact}</p>
              {v.phone && (
                <a href={`tel:${v.phone.replace(/\s/g, "")}`} className={buttonVariants({ variant: "outline", className: "h-11 w-full justify-start" })}>
                  <Phone aria-hidden className="size-4" /> {t.vendor.call} · {v.phone}
                </a>
              )}
              <div className="grid grid-cols-2 gap-2">
                {v.whatsapp && (
                  <a href={`https://wa.me/${digits(v.whatsapp)}`} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", className: "h-11" })}>
                    {t.vendor.whatsapp}
                  </a>
                )}
                {v.viber && (
                  <a href={`viber://chat?number=%2B${digits(v.viber)}`} className={buttonVariants({ variant: "outline", className: "h-11" })}>
                    {t.vendor.viber}
                  </a>
                )}
                {/* Only the links the business filled in; Facebook and Instagram share a row when both exist. */}
                {v.website && (
                  <a href={v.website} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline", className: "col-span-2 h-11 min-w-0" })}>
                    <Globe aria-hidden className="size-4" /> <span className="truncate">{new URL(v.website).hostname.replace(/^www\./, "")}</span>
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
            </div>

            {(v.address || v.mapUrl) && (
              <div className="space-y-1 border-t pt-4 text-sm">
                <p className="font-medium">{t.vendor.address}</p>
                {v.address && <p className="text-muted-foreground">{v.address}</p>}
                {v.mapUrl && (
                  <a href={v.mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center text-primary underline">
                    <MapPin aria-hidden className="size-4" /> {t.vendor.map}
                  </a>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
