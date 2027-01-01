import Link from "next/link";
import { ArrowLeft, Bell, CalendarDays, LogOut, Search } from "lucide-react";
import { logout } from "@/app/actions/auth";
import { AccountMenu } from "@/components/account-menu";
import { TabNav, type Tab } from "@/components/dashboard-nav";
import { MobileMenu } from "@/components/mobile-menu";
import { LanguageSwitch, Logo } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { ADMIN_COLLECTIONS, type AdminCollection } from "@/lib/admin-schema";
import { hasCollection, waiting } from "@/lib/adminService";
import { requireRole } from "@/lib/auth";
import { storageMode } from "@/lib/data/store";
import { fmt, formatDate } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";

const ICONS: Record<AdminCollection, Tab["icon"]> = {
  users: "guests", events: "events", rsvps: "replies", photos: "album", vendors: "services", categories: "categories", reviews: "plan", files: "files",
};

export async function generateMetadata() {
  return { title: (await getI18n()).t.admin.title };
}

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const session = await requireRole("admin");
  const [{ t, locale }, requests] = await Promise.all([getI18n(), waiting()]);
  const a = t.admin;
  const name = session.name.trim() || a.roles.admin;
  const tabs: Tab[] = [
    { href: "/admin", label: a.dashboard, icon: "dashboard" },
    { href: "/admin/requests", label: a.requests, icon: "requests", count: requests.length },
    ...ADMIN_COLLECTIONS.filter(hasCollection).map((name) => ({ href: `/admin/${name}`, label: a.collections[name], icon: ICONS[name] })),
  ];
  const menu = (
    <>
      <TabNav tabs={tabs} label={a.title} vertical />
      <div className="mt-auto space-y-1 border-t pt-4">
        <Link href="/" className={buttonVariants({ variant: "ghost", className: "w-full justify-start px-4 text-left" })}><ArrowLeft aria-hidden /> {a.toSite}</Link>
        <form action={logout}><Button variant="ghost" className="w-full justify-start px-4"><LogOut aria-hidden /> {t.nav.logout}</Button></form>
        <Badge variant="secondary" className="mt-3 h-auto max-w-full whitespace-normal">
          {fmt(a.storage, { mode: { file: a.storageFile, memory: a.storageMemory, mongo: a.storageMongo }[storageMode()] })}
        </Badge>
      </div>
    </>
  );
  return (
    <div className="admin-panel flex flex-1">
      <aside className="admin-dark sticky top-0 flex h-screen w-64 shrink-0 flex-col gap-5 overflow-y-auto bg-background px-3 py-5 text-foreground max-xl:hidden print:hidden">
        <Logo className="px-3" />
        {menu}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="admin-dark sticky top-0 z-40 flex flex-wrap items-center gap-x-4 gap-y-3 max-sm:gap-x-2 bg-background px-4 py-3 text-foreground sm:px-6 print:hidden">
          <MobileMenu label={t.nav.menu}>{menu}</MobileMenu>
          <h1 className="text-xl font-semibold max-sm:text-base">{a.title}</h1>
          <form action="/admin/search" role="search" className="min-w-0 flex-1 max-md:order-last max-md:basis-full md:max-w-md">
            <InputGroup>
              <InputGroupInput type="search" name="q" required maxLength={100} aria-label={a.search} placeholder={a.search} />
              <InputGroupAddon><Search aria-hidden /></InputGroupAddon>
            </InputGroup>
          </form>
          <div className="ml-auto flex items-center gap-2">
            <p className="flex items-center gap-2 text-sm text-muted-foreground max-lg:hidden"><CalendarDays aria-hidden className="size-5" /> {formatDate(new Date(), locale)}</p>
            <LanguageSwitch locale={locale} className="max-sm:hidden" />
            <Link href="/admin/requests" title={a.attention} aria-label={`${a.attention}: ${requests.length}`} className={buttonVariants({ variant: "ghost", size: "icon", className: "relative" })}>
              <Bell aria-hidden />
              {requests.length > 0 && <Badge variant="destructive" aria-hidden className="absolute top-0 right-0 min-h-5 min-w-5 bg-destructive px-1 py-0 text-destructive-foreground">{requests.length}</Badge>}
            </Link>
            <AccountMenu greeting={name} name={name} canEditPhoto={false} label={t.nav.account} emailLabel={t.nav.email} homeHref="/admin" homeLabel={t.nav.admin} logoutLabel={t.nav.logout} logout={logout} />
          </div>
        </header>
        <main className="flex-1 overflow-x-clip px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
