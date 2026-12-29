import { notFound } from "next/navigation";
import { AdminForm } from "@/components/admin-form";
import { ADMIN, isAdminCollection } from "@/lib/admin-schema";
import { getRecord } from "@/lib/adminService";
import { loadForm, recordTitle } from "@/lib/admin-view";
import { requireRole } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";

export default async function AdminEdit({ params }: PageProps<"/admin/[collection]/[id]/edit">) {
  await requireRole("admin");
  const [{ collection: name, id }, { t, locale }] = await Promise.all([params, getI18n()]);
  const doc = isAdminCollection(name) && !ADMIN[name].viewOnly ? await getRecord(name, id) : null;
  if (!isAdminCollection(name) || !doc) notFound();
  const { refs, version, specs, values } = await loadForm(t, locale, name, doc);
  return (
    <section className="space-y-6">
      <h2 className="text-3xl font-normal break-words">{t.common.edit}: {recordTitle({ t, refs }, doc)}</h2>
      <AdminForm name={name} id={id} version={version} specs={specs} values={values} />
    </section>
  );
}
