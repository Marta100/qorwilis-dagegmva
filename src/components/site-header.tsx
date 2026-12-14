import Link from "next/link";
import { BRAND, LOCALES } from "@/lib/config";
import { getSession } from "@/lib/auth";
import { homeFor } from "@/lib/jwt";
import { getI18n } from "@/lib/i18n/server";
import { logout, setLanguage } from "@/app/actions/auth";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export async function SiteHeader() {
  const [{ t, locale }, session] = await Promise.all([getI18n(), getSession()]);
  const panelLabel =
    session?.role === "admin" ? t.nav.admin : session?.role === "vendor" ? t.nav.vendorPanel : t.nav.dashboard;

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="font-heading text-2xl font-semibold tracking-wide text-primary">
          {BRAND.name}
          <span className="text-gold">.</span>
        </Link>
        <nav className="hidden items-center gap-5 text-sm md:flex">
          <Link href="/vendors" className="hover:text-primary">{t.nav.catalog}</Link>
          <Link href="/#invitations" className="hover:text-primary">{t.nav.invitations}</Link>
          <Link href="/pricing" className="hover:text-primary">{t.nav.pricing}</Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <form action={setLanguage} className="flex rounded-lg border p-0.5 text-xs">
            {LOCALES.map((l) => (
              <button
                key={l}
                name="lang"
                value={l}
                className={cn(
                  "rounded-md px-2 py-1 uppercase",
                  l === locale ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {l}
              </button>
            ))}
          </form>
          {session ? (
            <>
              <Link href={homeFor(session.role)} className={buttonVariants({ size: "sm" })}>
                {panelLabel}
              </Link>
              <form action={logout}>
                <button className={buttonVariants({ size: "sm", variant: "ghost" })}>{t.nav.logout}</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonVariants({ size: "sm", variant: "ghost" })}>
                {t.nav.login}
              </Link>
              <Link href="/register" className={buttonVariants({ size: "sm" })}>
                {t.nav.register}
              </Link>
            </>
          )}
        </div>
      </div>
      <nav className="flex gap-5 overflow-x-auto border-t px-4 py-2 text-sm md:hidden">
        <Link href="/vendors">{t.nav.catalog}</Link>
        <Link href="/#invitations">{t.nav.invitations}</Link>
        <Link href="/pricing">{t.nav.pricing}</Link>
      </nav>
    </header>
  );
}
