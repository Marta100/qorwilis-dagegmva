import Link from "next/link";
import { notFound } from "next/navigation";
import { CITIES, pick } from "@/lib/config";
import { getDb, isId } from "@/lib/data";
import { getSession } from "@/lib/auth";
import { fmt, formatDate } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FavoriteButton, ReviewForm } from "@/components/vendor-actions";

const digits = (s?: string) => (s ?? "").replace(/\D/g, "");

export default async function VendorPage({ params }: PageProps<"/vendors/[id]">) {
  const { id } = await params;
  if (!isId(id)) notFound();
  const db = await getDb();
  const [{ t, locale }, session, v] = await Promise.all([getI18n(), getSession(), db.vendors.findById(id)]);
  if (!v) notFound();
  const canSeeUnapproved = session && (session.role === "admin" || v.owner === session.userId);
  if (v.status !== "approved" && !canSeeUnapproved) notFound();

  const [category, reviews, me] = await Promise.all([
    db.categories.findOne({ slug: v.category }),
    db.reviews.find({ vendor: id, hidden: false }, { sort: { createdAt: -1 }, limit: 50 }),
    session?.role === "couple" ? db.users.findById(session.userId) : null,
  ]);
  const isFav = !!me?.favorites.includes(id);
  const city = CITIES.find((c) => c.id === v.city);
  const description = pick(v.description, locale);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Link href={`/vendors?category=${v.category}`} className="text-sm text-muted-foreground hover:text-primary">
        ← {category ? pick(category.name, locale) : t.nav.catalog}
      </Link>

      <div className="mt-4 flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-4xl font-semibold">{v.name}</h1>
          <p className="mt-2 text-muted-foreground">
            {category?.icon} {category ? pick(category.name, locale) : v.category} · {city ? pick(city.name, locale) : v.city}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
            {v.priceFrom != null && <Badge variant="secondary">{fmt(t.catalog.fromPrice, { price: v.priceFrom })}</Badge>}
            {v.capacity != null && <Badge variant="secondary">{fmt(t.catalog.upToGuests, { n: v.capacity })}</Badge>}
            {v.ratingCount > 0 && (
              <span>
                <span className="text-gold">★</span> {v.ratingAvg.toFixed(1)} · {fmt(t.catalog.reviewsCount, { n: v.ratingCount })}
              </span>
            )}
            {v.isDemo && <Badge variant="outline">{t.common.demo}</Badge>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {v.phone && (
            <a href={`tel:${v.phone.replace(/\s/g, "")}`} className={buttonVariants({ className: "h-10 px-4" })}>
              📞 {t.vendor.call}
            </a>
          )}
          {v.whatsapp && (
            <a href={`https://wa.me/${digits(v.whatsapp)}`} target="_blank" rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline", className: "h-10 px-4" })}>
              {t.vendor.whatsapp}
            </a>
          )}
          {v.viber && (
            <a href={`viber://chat?number=%2B${digits(v.viber)}`}
              className={buttonVariants({ variant: "outline", className: "h-10 px-4" })}>
              {t.vendor.viber}
            </a>
          )}
          {session?.role === "couple" && <FavoriteButton vendorId={id} initial={isFav} />}
        </div>
      </div>

      {v.photos.length > 0 && (
        <div className="mt-8 grid grid-cols-2 gap-2 md:grid-cols-3">
          {v.photos.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt={`${v.name} ${i + 1}`}
              className={i === 0 ? "col-span-2 aspect-video w-full rounded-xl object-cover md:row-span-2 md:h-full" : "aspect-square w-full rounded-xl object-cover"} />
          ))}
        </div>
      )}

      <div className="mt-10 grid gap-10 md:grid-cols-3">
        <div className="space-y-4 md:col-span-2">
          <h2 className="text-2xl font-semibold">{t.vendor.about}</h2>
          <p className="whitespace-pre-line leading-relaxed">{description}</p>
        </div>
        {(v.address || v.mapUrl) && (
          <aside className="space-y-2 rounded-xl border bg-card p-4 text-sm">
            <p className="font-medium">{t.vendor.address}</p>
            {v.address && <p>{v.address}</p>}
            {v.mapUrl && (
              <a href={v.mapUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                📍 {t.vendor.openMap}
              </a>
            )}
          </aside>
        )}
      </div>

      <section className="mt-12 space-y-4">
        <h2 className="text-2xl font-semibold">{t.vendor.reviews}</h2>
        {reviews.length === 0 && <p className="text-muted-foreground">{t.vendor.noReviews}</p>}
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r._id} className="rounded-xl border bg-card p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{r.userName}</span>
                <span className="text-muted-foreground">{formatDate(r.createdAt, locale)}</span>
              </div>
              <p className="text-gold">{"★".repeat(r.rating)}<span className="text-muted-foreground/30">{"★".repeat(5 - r.rating)}</span></p>
              {r.text && <p className="mt-1 whitespace-pre-line text-sm">{r.text}</p>}
            </li>
          ))}
        </ul>
        {v.status === "approved" &&
          (session?.role === "couple" ? (
            <ReviewForm vendorId={id} />
          ) : (
            <p className="text-sm text-muted-foreground">
              <Link href={`/login?next=/vendors/${id}`} className="text-primary underline">{t.nav.login}</Link> — {t.vendor.loginToReview}
            </p>
          ))}
      </section>
    </div>
  );
}
