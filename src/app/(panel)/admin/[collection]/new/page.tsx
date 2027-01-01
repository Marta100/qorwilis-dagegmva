import { notFound } from "next/navigation";
import { AdminForm } from "@/components/admin-form";
import { ADMIN, isAdminCollection } from "@/lib/admin-schema";
import { loadForm } from "@/lib/admin-view";
import { requireRole } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";

export default async function AdminNew({ params }: PageProps<"/admin/[collection]/new">) {
  await requireRole("admin");
  const [{ collection: name }, { t, locale }] = await Promise.all([params, getI18n()]);
  if (!isAdminCollection(name) || ADMIN[name].viewOnly) notFound();
  const { specs, values } = await loadForm(t, locale, name, null);
  return (
    <section className="space-y-6">
      <h2 className="text-3xl font-normal">{t.admin.collections[name]}: {t.admin.create}</h2>
      <AdminForm name={name} id={null} specs={specs} values={values} />
    </section>
  );
}
