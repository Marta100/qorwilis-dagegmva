import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { CITIES, PLAN_IDS, PLANS, pick } from "@/lib/config";
import { storageMode } from "@/lib/data/store";
import {
  getUsersByIds,
  getVendorsByIds,
  listAllEvents,
  listCategories,
  listFeaturedRequests,
  listRecentReviews,
  listVendorsByStatus,
} from "@/lib/dataService";
import { fmt, formatDate } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { addCategory, approveVendor, rejectVendor, setEventPlan, setFeatured, setReviewHidden } from "@/app/actions/admin";
import { planLabel } from "@/components/pricing-cards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-2xl font-semibold">
        {title} {count != null && <span className="text-base text-muted-foreground">({count})</span>}
      </h2>
      {children}
    </section>
  );
}

export default async function AdminPage() {
  await requireRole("admin");
  const [{ t, locale }, categories, pending, vendors, featuredReqs, events, reviews] = await Promise.all([
    getI18n(),
    listCategories(),
    listVendorsByStatus("pending"),
    listVendorsByStatus({ $ne: "pending" }),
    listFeaturedRequests(),
    listAllEvents(),
    listRecentReviews(),
  ]);
  const a = t.admin;
  const [owners, reviewVendors] = await Promise.all([
    getUsersByIds([...new Set(events.map((e) => e.owner))]),
    getVendorsByIds([...new Set(reviews.map((r) => r.vendor))]),
  ]);
  const ownerEmail = new Map(owners.map((u) => [u._id, u.email]));
  const vendorName = new Map(reviewVendors.map((v) => [v._id, v.name]));
  const catName = (slug: string) => pick(categories.find((x) => x.slug === slug)?.name, locale) || slug;
  const cityName = (id: string) => pick(CITIES.find((c) => c.id === id)?.name, locale) || id;
  const requests = events.filter((e) => e.planRequest).sort((x, y) => y.planRequest!.requestedAt.localeCompare(x.planRequest!.requestedAt));
  const ref = (id: string) => `KB-${id.slice(-6).toUpperCase()}`;

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-semibold">{a.title}</h1>
        <p className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">
          {fmt(a.storage, { mode: storageMode() === "file" ? a.storageFile : a.storageMemory })}
        </p>
      </div>

      <Section title={a.pendingVendors} count={pending.length}>
        {pending.length === 0 && <p className="text-muted-foreground">{a.noPending}</p>}
        <div className="grid gap-3 md:grid-cols-2">
          {pending.map((v) => (
            <div key={v._id} className="space-y-2 rounded-2xl border bg-card p-4">
              <div className="flex justify-between gap-2">
                <Link href={`/vendors/${v._id}`} className="font-semibold text-primary underline">{v.name}</Link>
                <span className="text-sm text-muted-foreground">{catName(v.category)} · {cityName(v.city)}</span>
              </div>
              <p className="line-clamp-3 text-sm">{v.short?.ka || v.description?.ka}</p>
              <p className="text-xs text-muted-foreground">{v.phone} · {v.photos.length} 📷 · {v.services.length} ₾</p>
              <div className="flex flex-wrap gap-2">
                <form action={approveVendor}>
                  <input type="hidden" name="id" value={v._id} />
                  <Button size="sm">{a.approve}</Button>
                </form>
                <form action={rejectVendor} className="flex flex-1 gap-2">
                  <input type="hidden" name="id" value={v._id} />
                  <Input name="reason" placeholder={a.rejectReason} className="h-7" />
                  <Button size="sm" variant="destructive">{a.reject}</Button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title={a.featuredRequests} count={featuredReqs.length}>
        {featuredReqs.length === 0 && <p className="text-muted-foreground">{a.noRequests}</p>}
        <ul className="divide-y rounded-2xl border bg-card">
          {featuredReqs.map((v) => (
            <li key={v._id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
              <Link href={`/vendors/${v._id}`} className="font-medium text-primary underline">{v.name}</Link>
              <Badge variant="secondary">{v.status}</Badge>
              <form action={setFeatured} className="ml-auto">
                <input type="hidden" name="id" value={v._id} />
                <input type="hidden" name="featured" value="true" />
                <Button size="sm">★ {a.makeFeatured}</Button>
              </form>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={a.planRequests} count={requests.length}>
        {requests.length === 0 && <p className="text-muted-foreground">{a.noRequests}</p>}
        <ul className="divide-y rounded-2xl border bg-card">
          {requests.map((e) => (
            <li key={e._id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
              <span className="font-mono font-semibold">{ref(e._id)}</span>
              <span>{e.title}</span>
              <span className="text-muted-foreground">{ownerEmail.get(e.owner)}</span>
              <span>
                {planLabel(t, e.plan)} → <b>{planLabel(t, e.planRequest!.plan)}</b> ({PLANS[e.planRequest!.plan].price} ₾)
              </span>
              <span className="text-muted-foreground">{formatDate(e.planRequest!.requestedAt, locale)}</span>
              <form action={setEventPlan} className="ml-auto">
                <input type="hidden" name="id" value={e._id} />
                <input type="hidden" name="plan" value={e.planRequest!.plan} />
                <Button size="sm">{a.activate}</Button>
              </form>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={a.events} count={events.length}>
        <div className="overflow-x-auto rounded-2xl border bg-card">
          <table className="w-full min-w-[40rem] text-sm">
            <tbody>
              {events.map((e) => (
                <tr key={e._id} className="border-t first:border-0">
                  <td className="p-2 font-mono">{ref(e._id)}</td>
                  <td className="p-2">{t.eventTypes[e.type]}: {e.title}</td>
                  <td className="p-2 text-muted-foreground">{ownerEmail.get(e.owner)}</td>
                  <td className="p-2">{formatDate(e.date, locale)}</td>
                  <td className="p-2">
                    <form action={setEventPlan} className="flex gap-2">
                      <input type="hidden" name="id" value={e._id} />
                      <NativeSelect name="plan" defaultValue={e.plan} className="h-7 w-36">
                        {PLAN_IDS.map((p) => <option key={p} value={p}>{planLabel(t, p)}</option>)}
                      </NativeSelect>
                      <Button size="sm" variant="outline">{a.activate}</Button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title={a.reviews}>
        <ul className="divide-y rounded-2xl border bg-card">
          {reviews.map((r) => (
            <li key={r._id} className="flex flex-wrap items-start gap-3 p-3 text-sm">
              <span className="text-gold">{"★".repeat(r.rating)}</span>
              <span className="font-medium">{vendorName.get(r.vendor)}</span>
              <span className="text-muted-foreground">{r.userName}</span>
              <span className="flex-1">{r.text}</span>
              {r.hidden && <Badge variant="secondary">{a.hidden}</Badge>}
              <form action={setReviewHidden}>
                <input type="hidden" name="id" value={r._id} />
                <input type="hidden" name="hidden" value={String(!r.hidden)} />
                <Button size="sm" variant="outline">{r.hidden ? a.show : a.hide}</Button>
              </form>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={a.allVendors} count={vendors.length}>
        <ul className="divide-y rounded-2xl border bg-card">
          {vendors.map((v) => (
            <li key={v._id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
              <Link href={`/vendors/${v._id}`} className="font-medium text-primary underline">{v.name}</Link>
              <span className="text-muted-foreground">{catName(v.category)} · {cityName(v.city)}</span>
              <Badge variant={v.status === "approved" ? "default" : "secondary"}>{v.status}</Badge>
              {v.featured && <Badge variant="outline">★</Badge>}
              <div className="ml-auto flex gap-2">
                <form action={setFeatured}>
                  <input type="hidden" name="id" value={v._id} />
                  <input type="hidden" name="featured" value={String(!v.featured)} />
                  <Button size="sm" variant="ghost">{v.featured ? a.removeFeatured : `★ ${a.makeFeatured}`}</Button>
                </form>
                <form action={v.status === "approved" ? rejectVendor : approveVendor}>
                  <input type="hidden" name="id" value={v._id} />
                  <Button size="sm" variant="outline">{v.status === "approved" ? a.reject : a.approve}</Button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={a.categories} count={categories.length}>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <Badge key={c.slug} variant="secondary">{c.icon} {pick(c.name, locale)} <span className="opacity-50">/{c.slug}</span></Badge>
          ))}
        </div>
        <form action={addCategory} className="grid gap-2 rounded-2xl border bg-card p-4 sm:grid-cols-6">
          <Input name="slug" required placeholder="slug" pattern="[a-z0-9-]{2,40}" />
          <Input name="icon" placeholder="🎉" />
          <Input name="ka" required placeholder="ქართ." />
          <Input name="en" placeholder="EN" />
          <Input name="ru" placeholder="RU" />
          <Button>{a.addCategory}</Button>
        </form>
      </Section>
    </div>
  );
}
