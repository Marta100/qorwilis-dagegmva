import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import Link from "next/link";
import { Camera, Star } from "lucide-react";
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
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

function Section({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section className="space-y-5">
      <h2 className="text-3xl font-normal">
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
  const ref = (id: string) => `GV-${id.slice(-6).toUpperCase()}`;

  return (
    <div className="mx-auto max-w-7xl space-y-16 px-4 sm:px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-4xl font-normal">{a.title}</h1>
        <Badge variant="secondary">
          {fmt(a.storage, { mode: { file: a.storageFile, memory: a.storageMemory, mongo: a.storageMongo }[storageMode()] })}
        </Badge>
      </div>

      <Section title={a.pendingVendors} count={pending.length}>
        {pending.length === 0 && <p className="text-muted-foreground">{a.noPending}</p>}
        <div className="grid gap-6 lg:grid-cols-2">
          {pending.map((v) => (
            <Card key={v._id}><CardContent className="space-y-4">
              <div className="flex justify-between gap-2">
                <Link href={`/vendors/${v._id}`} className="font-semibold text-primary underline">{v.name}</Link>
                <span className="text-sm text-muted-foreground">{catName(v.category)} · {cityName(v.city)}</span>
              </div>
              <p className="line-clamp-3">{v.short?.ka || v.description?.ka}</p>
              <p className="text-sm text-muted-foreground">{v.phone} · {v.photos.length} <Camera aria-hidden className="inline size-4.5 align-[-3px]" /> · {v.services.length} ₾</p>
              <div className="flex flex-wrap gap-2">
                <form action={approveVendor}>
                  <Input type="hidden" name="id" value={v._id} />
                  <Button size="sm">{a.approve}</Button>
                </form>
                <form action={rejectVendor} className="flex flex-1 gap-2">
                  <Input type="hidden" name="id" value={v._id} />
                  <Input name="reason" placeholder={a.rejectReason} />
                  <Button size="sm" variant="destructive">{a.reject}</Button>
                </form>
              </div>
            </CardContent></Card>
          ))}
        </div>
      </Section>

      <Section title={a.featuredRequests} count={featuredReqs.length}>
        {featuredReqs.length === 0 && <p className="text-muted-foreground">{a.noRequests}</p>}
        <Card className="gap-0 py-0 has-[>ul:empty]:hidden"><ul className="divide-y">
          {featuredReqs.map((v) => (
            <li key={v._id} className="flex flex-wrap items-center gap-4 px-6 py-5">
              <Link href={`/vendors/${v._id}`} className="font-medium text-primary underline">{v.name}</Link>
              <Badge variant="secondary">{v.status}</Badge>
              <form action={setFeatured} className="ml-auto">
                <Input type="hidden" name="id" value={v._id} />
                <Input type="hidden" name="featured" value="true" />
                <Button size="sm"><Star aria-hidden /> {a.makeFeatured}</Button>
              </form>
            </li>
          ))}
        </ul></Card>
      </Section>

      <Section title={a.planRequests} count={requests.length}>
        {requests.length === 0 && <p className="text-muted-foreground">{a.noRequests}</p>}
        <Card className="gap-0 py-0 has-[>ul:empty]:hidden"><ul className="divide-y">
          {requests.map((e) => (
            <li key={e._id} className="flex flex-wrap items-center gap-4 px-6 py-5">
              <span className="font-mono font-semibold">{ref(e._id)}</span>
              <span>{e.title}</span>
              <span className="text-muted-foreground">{ownerEmail.get(e.owner)}</span>
              <span>
                {planLabel(t, e.plan)} → <b>{planLabel(t, e.planRequest!.plan)}</b> ({PLANS[e.planRequest!.plan].price} ₾)
              </span>
              <span className="text-muted-foreground">{formatDate(e.planRequest!.requestedAt, locale)}</span>
              <form action={setEventPlan} className="ml-auto">
                <Input type="hidden" name="id" value={e._id} />
                <Input type="hidden" name="plan" value={e.planRequest!.plan} />
                <Button size="sm">{a.activate}</Button>
              </form>
            </li>
          ))}
        </ul></Card>
      </Section>

      <Section title={a.events} count={events.length}>
        <Card className="overflow-hidden py-0">
          <Table className="min-w-[60rem]">
            <TableBody>
              {events.map((e) => (
                <TableRow key={e._id}>
                  <TableCell className="font-mono">{ref(e._id)}</TableCell>
                  <TableCell>{t.eventTypes[e.type]}: {e.title}</TableCell>
                  <TableCell className="text-muted-foreground">{ownerEmail.get(e.owner)}</TableCell>
                  <TableCell>{formatDate(e.date, locale)}</TableCell>
                  <TableCell>
                    <form action={setEventPlan} className="flex gap-2">
                      <Input type="hidden" name="id" value={e._id} />
                      <NativeSelect name="plan" defaultValue={e.plan} aria-label={`${t.dash.tabs.plan}: ${e.title}`} className="w-36">
                        {PLAN_IDS.map((p) => <NativeSelectOption key={p} value={p}>{planLabel(t, p)}</NativeSelectOption>)}
                      </NativeSelect>
                      <Button size="sm" variant="outline">{a.activate}</Button>
                    </form>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </Section>

      <Section title={a.reviews}>
        <Card className="gap-0 py-0 has-[>ul:empty]:hidden"><ul className="divide-y">
          {reviews.map((r) => (
            <li key={r._id} className="flex flex-wrap items-start gap-4 px-6 py-5">
              <span className="flex items-center gap-1 font-medium"><Star aria-hidden className="size-5 fill-gold text-gold" /> {r.rating}/5</span>
              <span className="font-medium">{vendorName.get(r.vendor)}</span>
              <span className="text-muted-foreground">{r.userName}</span>
              <span className="flex-1">{r.text}</span>
              {r.hidden && <Badge variant="secondary">{a.hidden}</Badge>}
              <form action={setReviewHidden}>
                <Input type="hidden" name="id" value={r._id} />
                <Input type="hidden" name="hidden" value={String(!r.hidden)} />
                <Button size="sm" variant="outline">{r.hidden ? a.show : a.hide}</Button>
              </form>
            </li>
          ))}
        </ul></Card>
      </Section>

      <Section title={a.allVendors} count={vendors.length}>
        <Card className="gap-0 py-0 has-[>ul:empty]:hidden"><ul className="divide-y">
          {vendors.map((v) => (
            <li key={v._id} className="flex flex-wrap items-center gap-4 px-6 py-5">
              <Link href={`/vendors/${v._id}`} className="font-medium text-primary underline">{v.name}</Link>
              <span className="text-muted-foreground">{catName(v.category)} · {cityName(v.city)}</span>
              <Badge variant={v.status === "approved" ? "default" : "secondary"}>{v.status}</Badge>
              {v.featured && <Badge variant="gold"><Star aria-hidden /> {t.catalog.featured}</Badge>}
              <div className="ml-auto flex gap-2">
                <form action={setFeatured}>
                  <Input type="hidden" name="id" value={v._id} />
                  <Input type="hidden" name="featured" value={String(!v.featured)} />
                  <Button size="sm" variant="ghost"><Star aria-hidden /> {v.featured ? a.removeFeatured : a.makeFeatured}</Button>
                </form>
                <form action={v.status === "approved" ? rejectVendor : approveVendor}>
                  <Input type="hidden" name="id" value={v._id} />
                  <Button size="sm" variant="outline">{v.status === "approved" ? a.reject : a.approve}</Button>
                </form>
              </div>
            </li>
          ))}
        </ul></Card>
      </Section>

      <Section title={a.categories} count={categories.length}>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <Badge key={c.slug} variant="secondary" className="shrink whitespace-normal">{c.icon} {pick(c.name, locale)} <span className="font-mono">/{c.slug}</span></Badge>
          ))}
        </div>
        <Card><CardContent><form action={addCategory} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Input name="slug" required placeholder="slug" pattern="[a-z0-9-]{2,40}" />
          <Input name="icon" placeholder="🎉" />
          <Input name="ka" required placeholder="ქართ." />
          <Input name="en" placeholder="EN" />
          <Button>{a.addCategory}</Button>
        </form></CardContent></Card>
      </Section>
    </div>
  );
}
