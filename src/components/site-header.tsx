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
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex h-11 items-center font-display text-[1.7rem] leading-none text-[#a8854a]", className)}>
      {BRAND.name}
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
    <form action={setLanguage} className={cn("flex items-center text-sm text-muted-foreground", className)}>
      <span aria-hidden>[</span>
      {LOCALES.map((l) => (
        <button
          key={l}
          name="lang"
          value={l}
          aria-pressed={l === locale}
          className={cn(
            "h-10 min-w-9 px-1.5 uppercase",
            l === locale ? "font-semibold text-foreground" : "hover:text-foreground",
          )}
        >
          {l}
        </button>
      ))}
      <span aria-hidden>]</span>
    </form>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-[#e3d8c6] bg-[#f6f1e7]/95 backdrop-blur print:hidden">
      <div className="mx-auto flex h-14 max-w-[65rem] items-center gap-2 px-4 md:gap-4 lg:px-0">
        <Logo />
        <nav className="ml-4 hidden items-center gap-2 text-sm text-[#2a2622] md:flex">{links("flex h-11 items-center px-2.5 hover:text-[#8a6b38]")}</nav>
        <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-2">
          {languageSwitch("hidden md:flex")}
          {/* min-w-0 + shrink: truncates instead of pushing the buttons. Hidden md–lg, where the nav fills the row. */}
          {session && greetName ? (
            <AccountMenu
              className="min-w-0 max-w-[14rem] shrink md:hidden xl:block xl:max-w-[16rem]"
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
          {session ? (
            <>
              <Link href={homeFor(session.role)} className="hidden h-9 items-center rounded-md border border-[#c4a468] bg-[#fbf8f2] px-3.5 text-sm text-foreground transition hover:bg-[#f1e7d3] sm:inline-flex">
                {panelLabel}
              </Link>
              {/* md–lg hide the account menu, so logout stays reachable here. */}
              <form action={logout} className="hidden md:block xl:hidden">
                <button className={buttonVariants({ variant: "ghost", className: "h-11" })}>{t.nav.logout}</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonVariants({ variant: "ghost", className: "h-11 px-3" })}>
                {t.nav.login}
              </Link>
              <Link href="/register" className="hidden h-9 items-center rounded-md border border-[#c4a468] bg-[#fbf8f2] px-3.5 text-sm text-foreground transition hover:bg-[#f1e7d3] sm:inline-flex">
                {t.nav.register}
              </Link>
            </>
          )}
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
