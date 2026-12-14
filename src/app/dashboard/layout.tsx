import { requireRole } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { SideNav } from "@/components/side-nav";

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  await requireRole("couple");
  const { t } = await getI18n();
  const items = [
    { href: "/dashboard", label: t.dash.overview },
    { href: "/dashboard/wedding", label: t.dash.wedding },
    { href: "/dashboard/guests", label: t.dash.guests },
    { href: "/dashboard/budget", label: t.dash.budget },
    { href: "/dashboard/checklist", label: t.dash.checklist },
    { href: "/dashboard/favorites", label: t.dash.favorites },
    { href: "/dashboard/plan", label: t.dash.plan },
  ];
  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 md:grid-cols-[200px_1fr]">
      <aside className="md:sticky md:top-24 md:self-start">
        <SideNav items={items} />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
