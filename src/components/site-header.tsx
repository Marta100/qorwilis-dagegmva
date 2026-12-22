import Link from "next/link";
import { BRAND, LOCALES } from "@/lib/config";
import { getSession } from "@/lib/auth";
import { getUser } from "@/lib/dataService";
import { fmt } from "@/lib/i18n";
import { homeFor } from "@/lib/jwt";
import { getI18n } from "@/lib/i18n/server";
import { logout, setLanguage } from "@/app/actions/auth";
import { buttonVariants } from "@/components/ui/button";
import { BusinessButton } from "@/components/business-modal";
import { MobileMenu } from "@/components/mobile-menu";
import { AccountMenu } from "@/components/account-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("relative flex h-11 items-center font-display text-3xl leading-none text-primary", className)}>
      {BRAND.name}
      <svg aria-hidden viewBox="0 0 120 8" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-1 bottom-0.5 h-2 w-[calc(100%-0.5rem)] text-gold" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round">
        <path d="M2 5 C30 1, 50 7, 60 4 S95 1, 118 5" />
        <circle cx="60" cy="4" r="1.4" fill="currentColor" stroke="none" />
      </svg>
    </Link>
  );
}

export async function SiteHeader() {
  const [{ t, locale }, session] = await Promise.all([getI18n(), getSession()]);
  // Profile from the store (MongoDB in production); then the session's name, then the email's local part.
  const user = session && session.role !== "admin" ? await getUser(session.userId) : null;
  const greetName = session ? user?.name?.trim() || session.name.trim() || user?.email?.split("@")[0] || "" : "";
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
        {/* basis-0 + min-w-0: only takes leftover room and truncates, so it never pushes the buttons. Hidden md–lg, where the nav fills the row. */}
        {session && greetName ? (
          <AccountMenu
            className="max-w-[14rem] flex-1 basis-0 md:hidden xl:block xl:max-w-[16rem]"
            greeting={fmt(t.dash.hello, { name: greetName })}
            name={greetName}
            email={user?.email}
            label={t.nav.account}
            emailLabel={t.nav.email}
            homeHref={homeFor(session.role)}
            homeLabel={panelLabel}
            logoutLabel={t.nav.logout}
            logout={logout}
          />
        ) : null}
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
