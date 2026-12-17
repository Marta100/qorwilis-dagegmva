import Link from "next/link";
import { BRAND, LOCALES } from "@/lib/config";
import { getSession } from "@/lib/auth";
import { homeFor } from "@/lib/jwt";
import { getI18n } from "@/lib/i18n/server";
import { logout, setLanguage } from "@/app/actions/auth";
import { buttonVariants } from "@/components/ui/button";
import { BusinessButton } from "@/components/business-modal";
import { MobileMenu } from "@/components/mobile-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex h-11 items-center font-heading text-2xl font-semibold tracking-wide text-primary", className)}>
      {BRAND.name}
      <span className="text-gold">.</span>
    </Link>
  );
}

export async function SiteHeader() {
  const [{ t, locale }, session] = await Promise.all([getI18n(), getSession()]);
  const panelLabel =
    session?.role === "admin" ? t.nav.admin : session?.role === "vendor" ? t.nav.vendorPanel : t.nav.dashboard;
  const links = (cls: string) => (
    <>
      <Link href="/vendors" className={cls}>{t.nav.vendors}</Link>
      <Link href="/pricing" className={cls}>{t.nav.pricing}</Link>
      <BusinessButton className={cls}>{t.nav.business}</BusinessButton>
    </>
  );

  const languageSwitch = (className: string) => (
    <form action={setLanguage} className={cn("flex rounded-full border bg-card p-0.5 text-xs", className)}>
      {LOCALES.map((l) => (
        <button
          key={l}
          name="lang"
          value={l}
          aria-pressed={l === locale}
          className={cn(
            "h-10 min-w-11 flex-1 rounded-full px-2 uppercase",
            l === locale ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {l}
        </button>
      ))}
    </form>
  );

  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur print:hidden">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 md:gap-4">
        <Logo />
        <nav className="hidden items-center gap-1 text-sm md:flex">{links("flex h-11 items-center rounded-full px-3 hover:text-primary")}</nav>
        <div className="ml-auto flex min-w-0 items-center gap-2">
          {languageSwitch("hidden md:flex")}
          {session ? (
            <>
              <Link href={homeFor(session.role)} className={cn(buttonVariants(), "hidden h-11 rounded-full px-4 sm:inline-flex")}>
                {panelLabel}
              </Link>
              <form action={logout} className="hidden md:block">
                <button className={buttonVariants({ variant: "ghost", className: "h-11" })}>{t.nav.logout}</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonVariants({ variant: "ghost", className: "h-11 px-3" })}>
                {t.nav.login}
              </Link>
              <Link href="/register" className={cn(buttonVariants(), "hidden h-11 rounded-full px-4 sm:inline-flex")}>
                {t.nav.register}
              </Link>
            </>
          )}
          <ThemeToggle />
          {/* Phones: one header row; links, language and logout live in the menu. */}
          <MobileMenu label={t.nav.menu}>
            {session && (
              <Link href={homeFor(session.role)} className={cn(buttonVariants(), "h-11 w-full rounded-xl sm:hidden")}>
                {panelLabel}
              </Link>
            )}
            <nav className="flex flex-col text-sm">{links("flex h-11 w-full items-center rounded-xl px-3 text-left hover:bg-muted")}</nav>
            <div className="border-t pt-2">{languageSwitch("w-full justify-between")}</div>
            {session && (
              <form action={logout}>
                <button className={buttonVariants({ variant: "ghost", className: "h-11 w-full justify-start" })}>{t.nav.logout}</button>
              </form>
            )}
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}
