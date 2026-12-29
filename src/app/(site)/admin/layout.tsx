import { TabNav, type Tab } from "@/components/dashboard-nav";
import { Badge } from "@/components/ui/badge";
import { ADMIN_COLLECTIONS, type AdminCollection } from "@/lib/admin-schema";
import { hasCollection } from "@/lib/adminService";
import { requireRole } from "@/lib/auth";
import { storageMode } from "@/lib/data/store";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";

const ICONS: Record<AdminCollection, Tab["icon"]> = {
  users: "guests", events: "events", rsvps: "replies", photos: "album", vendors: "services", categories: "categories", reviews: "plan", files: "files",
};

export async function generateMetadata() {
  return { title: (await getI18n()).t.admin.title };
}

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireRole("admin");
  const a = (await getI18n()).t.admin;
  const tabs: Tab[] = [
    { href: "/admin", label: a.dashboard, icon: "dashboard" },
    { href: "/admin/requests", label: a.requests, icon: "requests" },
    ...ADMIN_COLLECTIONS.filter(hasCollection).map((name) => ({ href: `/admin/${name}`, label: a.collections[name], icon: ICONS[name] })),
  ];
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-4xl font-normal">{a.title}</h1>
        <Badge variant="secondary" className="h-auto max-w-full whitespace-normal">
          {fmt(a.storage, { mode: { file: a.storageFile, memory: a.storageMemory, mongo: a.storageMongo }[storageMode()] })}
        </Badge>
      </div>
      <TabNav tabs={tabs} label={a.title} />
      {children}
    </div>
  );
}
