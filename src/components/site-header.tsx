import Link from "next/link";
import { BRAND, LOCALES, type Locale } from "@/lib/config";
import { getSession } from "@/lib/auth";
import { getUser } from "@/lib/dataService";
import { fmt } from "@/lib/i18n";
import { homeFor } from "@/lib/jwt";
import { getI18n } from "@/lib/i18n/server";
import { logout, setLanguage } from "@/app/actions/auth";
import { Button, buttonVariants } from "@/components/ui/button";
import { BusinessButton } from "@/components/business-modal";
import { HeaderNav } from "@/components/header-nav";
import { MobileMenu } from "@/components/mobile-menu";
import { AccountMenu } from "@/components/account-menu";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex h-12 shrink-0 items-center gap-2 font-display text-[1.75rem] sm:text-[2.125rem] leading-none text-foreground", className)}>
      {/* Gold leaf accent before the wordmark. */}
      <svg aria-hidden viewBox="0 0 40 32" className="h-8 w-10 shrink-0 max-sm:hidden" fill="none" stroke="#d9b873" strokeWidth="1.1" strokeLinecap="round">
        <path d="M4 28C14 22 24 14 36 4" />
        {[[10, 24, -40], [17, 19, 30], [23, 14, -45], [29, 9, 25]].map(([x, y, r]) => (
          <path key={x} d="M0 0c3-6 9-8 13-7-3 6-8 8-13 7Z" transform={`translate(${x} ${y}) rotate(${r})`} />
        ))}
      </svg>
      {BRAND.name}
    </Link>
  );
}

export function LanguageSwitch({ locale, className }: { locale: Locale; className?: string }) {
  return (
    <form action={setLanguage} className={cn("flex items-center", className)}>
      {LOCALES.map((l) => (
        <Button key={l} name="lang" value={l} variant="ghost" size="sm" aria-pressed={l === locale}
          className={cn("px-3 uppercase", l === locale ? "bg-champagne font-semibold text-primary" : "text-muted-foreground")}>
          {l}
        </Button>
      ))}
    </form>
  );
}

export async function SiteHeader() {
  const [{ t, locale }, session] = await Promise.all([getI18n(), getSession()]);
  // Profile from the store (MongoDB in production); then the session's name, then the email's local part.
  const user = session && session.role !== "admin" ? await getUser(session.userId) : null;
  const greetName = session ? user?.name?.trim() || session.name.trim() || user?.email?.split("@")[0] || "" : "";
  const panelLabel =
    session?.role === "admin" ? t.nav.admin : session?.role === "vendor" ? t.nav.vendorPanel : t.nav.dashboard;
  const createHref = session?.role === "host" ? "/dashboard#create" : "/register";
  const menuLink = buttonVariants({ variant: "ghost", className: "w-full justify-start px-4 text-left" });

  return (
    <header className="on-dark sticky top-0 z-40 bg-background text-foreground print:hidden">
      <div className="mx-auto flex h-20 max-w-[1408px] items-center gap-2 px-4 sm:px-6 md:gap-3">
        <Logo />
        <HeaderNav createHref={createHref} />
        <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-2">
          <LanguageSwitch locale={locale} className="max-md:hidden" />
          {/* min-w-0 + shrink: truncates instead of pushing the buttons. */}
          {session && greetName ? (
            <AccountMenu
              greeting={fmt(t.dash.hello, { name: greetName })}
              name={greetName}
              email={user?.email}
              photoUrl={user?.photoUrl}
              canEditPhoto={!!user}
              label={t.nav.account}
              emailLabel={t.nav.email}
              homeHref={homeFor(session.role)}
              homeLabel={panelLabel}
              logoutLabel={t.nav.logout}
              logout={logout}
            />
          ) : null}
          {session ? (
            <Link href={homeFor(session.role)} className={buttonVariants({ className: "max-md:hidden xl:max-[1400px]:hidden" })}>{panelLabel}</Link>
          ) : (
            <>
              <Link href="/login" className={buttonVariants({ variant: "ghost", className: "px-4" })}>{t.nav.login}</Link>
              <Link href="/register" className={buttonVariants({ className: "max-md:hidden" })}>{t.nav.register}</Link>
            </>
          )}
          {/* Phones and tablets: one header row; links, language and logout live in the menu. */}
          <MobileMenu label={t.nav.menu}>
            <Link href={session ? homeFor(session.role) : "/register"} className={buttonVariants({ className: "w-full md:hidden" })}>
              {session ? panelLabel : t.nav.register}
            </Link>
            <nav className="flex flex-col gap-1">
              <Link href="/" className={menuLink}>{t.nav.home}</Link>
              <Link href="/#events" className={menuLink}>{t.nav.events}</Link>
              <Link href="/vendors" className={menuLink}>{t.nav.vendors}</Link>
              <Link href="/pricing" className={menuLink}>{t.nav.pricing}</Link>
              <BusinessButton variant="ghost" className="w-full justify-start px-4 text-left">{t.nav.business}</BusinessButton>
              <Link href="#contact" className={menuLink}>{t.nav.contact}</Link>
            </nav>
            <div className="border-t pt-4"><LanguageSwitch locale={locale} className="gap-2" /></div>
            {session && (
              <form action={logout}>
                <Button variant="outline" className="w-full">{t.nav.logout}</Button>
              </form>
            )}
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}
