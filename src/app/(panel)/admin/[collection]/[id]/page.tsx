import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { DeleteRecord } from "@/components/admin-form";
import { AdminValue } from "@/components/admin-value";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ADMIN, isAdminCollection } from "@/lib/admin-schema";
import { getRecord, hasCollection } from "@/lib/adminService";
import { fieldLabel, loadRefs, recordTitle } from "@/lib/admin-view";
import { requireRole } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";

export default async function AdminRecord({ params }: PageProps<"/admin/[collection]/[id]">) {
  await requireRole("admin");
  const [{ collection: name, id }, { t, locale }] = await Promise.all([params, getI18n()]);
  const doc = isAdminCollection(name) && hasCollection(name) ? await getRecord(name, decodeURIComponent(id)) : null;
  if (!isAdminCollection(name) || !doc) notFound();
  const ctx = { t, locale, name, refs: await loadRefs(name, locale, [doc]) };
  const title = recordTitle(ctx, doc);
  return (
    <section className="space-y-6">
      <Link href={`/admin/${name}`} className={buttonVariants({ variant: "ghost", size: "sm" })}><ArrowLeft aria-hidden /> {t.admin.collections[name]}</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="min-w-0 text-3xl font-normal break-words">{title}</h2>
        <div className="flex flex-wrap gap-3">
          {!ADMIN[name].viewOnly && <Link href={`/admin/${name}/${doc._id}/edit`} className={buttonVariants()}><Pencil aria-hidden /> {t.common.edit}</Link>}
          <DeleteRecord name={name} id={doc._id} title={title} leave />
        </div>
      </div>
      <Card><CardContent>
        <dl className="grid gap-x-8 gap-y-5 md:grid-cols-2">
          {ADMIN[name].fields.filter((f) => f.kind !== "password").map((f) => (
            <div key={f.key} className={f.kind === "rows" || f.kind === "area" ? "min-w-0 md:col-span-2" : "min-w-0"}>
              <dt className="text-sm text-muted-foreground">{fieldLabel(t, f.key)}</dt>
              <dd className="mt-1"><AdminValue f={f} doc={doc} ctx={ctx} /></dd>
            </div>
          ))}
        </dl>
      </CardContent></Card>
    </section>
  );
}
