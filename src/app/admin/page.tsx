import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { CITIES, PLAN_IDS, PLANS, pick } from "@/lib/config";
import { getDb } from "@/lib/data";
import { formatDate } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { getCategories } from "@/lib/queries";
import { planRef } from "@/lib/wedding";
import { addCategory, approveVendor, rejectVendor, setReviewHidden, setWeddingPlan } from "@/app/actions/admin";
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
  const db = await getDb();
  const [{ t, locale }, categories, pending, vendors, weddings, reviews] = await Promise.all([
    getI18n(),
    getCategories(),
    db.vendors.find({ status: "pending" }, { sort: { updatedAt: 1 } }),
    db.vendors.find({ status: { $ne: "pending" } }, { sort: { createdAt: -1 }, limit: 100 }),
    db.weddings.find({}, { sort: { createdAt: -1 }, limit: 200 }),
    db.reviews.find({}, { sort: { createdAt: -1 }, limit: 50 }),
  ]);
  const owners = new Map(
    (await db.users.find({ _id: { $in: weddings.map((w) => w.owner) } })).map((u) => [u._id, u.email]),
  );
  const vendorNames = new Map(
    (await db.vendors.find({ _id: { $in: reviews.map((r) => r.vendor) } })).map((v) => [v._id, v.name]),
  );
  const catName = (slug: string) => {
    const c = categories.find((x) => x.slug === slug);
    return c ? pick(c.name, locale) : slug;
  };
  const cityName = (id: string) => pick(CITIES.find((c) => c.id === id)?.name, locale) || id;
  const requests = weddings
    .filter((w) => w.planRequest?.plan)
    .sort((a, b) => b.planRequest!.requestedAt.localeCompare(a.planRequest!.requestedAt));

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-10">
      <h1 className="text-3xl font-semibold">{t.admin.title}</h1>

      <Section title={t.admin.pendingVendors} count={pending.length}>
        {pending.length === 0 && <p className="text-muted-foreground">{t.admin.none}</p>}
        <div className="grid gap-3 md:grid-cols-2">
          {pending.map((v) => (
            <div key={v._id} className="space-y-2 rounded-xl border bg-card p-4">
              <div className="flex justify-between gap-2">
                <Link href={`/vendors/${v._id}`} className="font-semibold text-primary underline">{v.name}</Link>
                <span className="text-sm text-muted-foreground">{catName(v.category)} · {cityName(v.city)}</span>
              </div>
              <p className="line-clamp-3 text-sm">{v.description?.ka}</p>
              <p className="text-xs text-muted-foreground">{v.phone} · {v.photos.length} 📷</p>
              <div className="flex flex-wrap gap-2">
                <form action={approveVendor}>
                  <input type="hidden" name="id" value={v._id} />
                  <Button size="sm">{t.admin.approve}</Button>
                </form>
                <form action={rejectVendor} className="flex flex-1 gap-2">
                  <input type="hidden" name="id" value={v._id} />
                  <Input name="reason" placeholder={t.admin.rejectReason} className="h-7" />
                  <Button size="sm" variant="destructive">{t.admin.reject}</Button>
                </form>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title={t.admin.planRequests} count={requests.length}>
        {requests.length === 0 && <p className="text-muted-foreground">{t.admin.none}</p>}
        <ul className="divide-y rounded-xl border bg-card">
          {requests.map((w) => (
            <li key={w._id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
              <span className="font-mono font-semibold">{planRef(w._id)}</span>
              <span>{w.partner1} & {w.partner2}</span>
              <span className="text-muted-foreground">{owners.get(w.owner)}</span>
              <span>
                {planLabel(t, w.plan)} → <b>{planLabel(t, w.planRequest!.plan)}</b> ({PLANS[w.planRequest!.plan].price}₾)
              </span>
              <span className="text-muted-foreground">{formatDate(w.planRequest!.requestedAt, locale)}</span>
              <form action={setWeddingPlan} className="ml-auto">
                <input type="hidden" name="id" value={w._id} />
                <input type="hidden" name="plan" value={w.planRequest!.plan} />
                <Button size="sm">{t.admin.activate}</Button>
              </form>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t.admin.weddings} count={weddings.length}>
        <div className="overflow-x-auto rounded-xl border bg-card">
          <table className="w-full text-sm">
            <tbody>
              {weddings.map((w) => (
                <tr key={w._id} className="border-t first:border-0">
                  <td className="p-2 font-mono">{planRef(w._id)}</td>
                  <td className="p-2">{w.partner1 || "—"} & {w.partner2 || "—"}</td>
                  <td className="p-2 text-muted-foreground">{owners.get(w.owner)}</td>
                  <td className="p-2">{formatDate(w.date, locale)}</td>
                  <td className="p-2">
                    <form action={setWeddingPlan} className="flex gap-2">
                      <input type="hidden" name="id" value={w._id} />
                      <NativeSelect name="plan" defaultValue={w.plan} className="h-7 w-36">
                        {PLAN_IDS.map((p) => <option key={p} value={p}>{planLabel(t, p)}</option>)}
                      </NativeSelect>
                      <Button size="sm" variant="outline">{t.admin.setPlan}</Button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title={t.admin.reviews}>
        {reviews.length === 0 && <p className="text-muted-foreground">{t.admin.none}</p>}
        <ul className="divide-y rounded-xl border bg-card">
          {reviews.map((r) => (
            <li key={r._id} className="flex flex-wrap items-start gap-3 p-3 text-sm">
              <span className="text-gold">{"★".repeat(r.rating)}</span>
              <span className="font-medium">{vendorNames.get(r.vendor)}</span>
              <span className="text-muted-foreground">{r.userName}</span>
              <span className="flex-1">{r.text}</span>
              {r.hidden && <Badge variant="secondary">{t.admin.hidden}</Badge>}
              <form action={setReviewHidden}>
                <input type="hidden" name="id" value={r._id} />
                <input type="hidden" name="hidden" value={String(!r.hidden)} />
                <Button size="sm" variant="outline">{r.hidden ? t.admin.show : t.admin.hide}</Button>
              </form>
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t.admin.allVendors} count={vendors.length}>
        <ul className="divide-y rounded-xl border bg-card">
          {vendors.map((v) => (
            <li key={v._id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
              <Link href={`/vendors/${v._id}`} className="font-medium text-primary underline">{v.name}</Link>
              <span className="text-muted-foreground">{catName(v.category)} · {cityName(v.city)}</span>
              <Badge variant={v.status === "approved" ? "default" : "secondary"}>{v.status}</Badge>
              {v.isDemo && <Badge variant="outline">{t.common.demo}</Badge>}
              {v.status !== "approved" && (
                <form action={approveVendor} className="ml-auto">
                  <input type="hidden" name="id" value={v._id} />
                  <Button size="sm" variant="outline">{t.admin.approve}</Button>
                </form>
              )}
              {v.status === "approved" && (
                <form action={rejectVendor} className="ml-auto">
                  <input type="hidden" name="id" value={v._id} />
                  <Button size="sm" variant="ghost">{t.admin.reject}</Button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t.admin.categories} count={categories.length}>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <Badge key={c.slug} variant="secondary">{c.icon} {pick(c.name, locale)} <span className="opacity-50">/{c.slug}</span></Badge>
          ))}
        </div>
        <form action={addCategory} className="grid gap-2 rounded-xl border bg-card p-4 sm:grid-cols-6">
          <Input name="slug" required placeholder={t.admin.slug} />
          <Input name="icon" placeholder={t.admin.icon} />
          <Input name="ka" required placeholder={t.admin.nameKa} />
          <Input name="en" placeholder={t.admin.nameEn} />
          <Input name="ru" placeholder={t.admin.nameRu} />
          <Button>{t.admin.addCategory}</Button>
        </form>
      </Section>
    </div>
  );
}
