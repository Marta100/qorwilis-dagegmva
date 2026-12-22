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
import { ChevronDown } from "lucide-react";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex h-11 items-center gap-1.5 font-display text-[1.7rem] leading-none text-[#9b7d45]", className)}>
      {/* Gold leaf accent before the wordmark. */}
      <svg aria-hidden viewBox="0 0 40 32" className="h-7 w-9 shrink-0" fill="none" stroke="#c8a86c" strokeWidth="1.1" strokeLinecap="round">
        <path d="M4 28C14 22 24 14 36 4" />
        {[[10, 24, -40], [17, 19, 30], [23, 14, -45], [29, 9, 25]].map(([x, y, r]) => (
          <path key={x} d="M0 0c3-6 9-8 13-7-3 6-8 8-13 7Z" transform={`translate(${x} ${y}) rotate(${r})`} />
        ))}
      </svg>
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
  const createHref = session?.role === "host" ? "/dashboard#create" : "/register";
  const types = ["wedding", "christening", "birthday", "engagement", "corporate", "other"] as const;
  // Phones: one flat list inside the menu.
  const links = (cls: string) => (
    <>
      <Link href="/" className={cls}>{t.nav.home}</Link>
      <Link href="/#events" className={cls}>{t.nav.events}</Link>
      <Link href="/vendors" className={cls}>{t.nav.vendors}</Link>
      <Link href="/pricing" className={cls}>{t.nav.pricing}</Link>
      <BusinessButton className={cls}>{t.nav.business}</BusinessButton>
      <Link href="#contact" className={cls}>{t.nav.contact}</Link>
    </>
  );
  const navItem = "flex h-16 items-center gap-1 px-3 text-[15px] text-[#212421] transition hover:text-[#5d1a29]";
  const menuItem = "flex h-10 w-full items-center rounded-lg px-3 text-left text-sm hover:bg-muted";
  // Hover or keyboard focus opens the panel; no script needed.
  const dropdown = (label: string, children: React.ReactNode) => (
    <div className="group relative">
      <button type="button" aria-haspopup="true" className={navItem}>
        {label}
        <ChevronDown aria-hidden className="size-3.5 transition group-focus-within:rotate-180 group-hover:rotate-180" />
      </button>
      <div className="invisible absolute left-0 top-[calc(100%-0.5rem)] z-50 min-w-56 translate-y-1 rounded-xl border bg-popover p-1.5 opacity-0 shadow-[0_14px_30px_rgb(74_21_33/0.12)] transition group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
        {children}
      </div>
    </div>
  );

  const languageSwitch = (className: string) => (
    <form action={setLanguage} className={cn("flex items-center text-sm text-muted-foreground", className)}>
      {LOCALES.map((l, i) => (
        <span key={l} className="flex items-center">
          {i > 0 && <span aria-hidden className="text-[#c8a86c]">|</span>}
        <button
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
        </span>
      ))}
    </form>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-[#e6dac4] bg-[#f8f5ef]/95 backdrop-blur print:hidden">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 md:gap-3">
        <Logo />
        <nav className="ml-6 hidden items-center lg:flex">
          <Link href="/" className={navItem}>{t.nav.home}</Link>
          {dropdown(t.nav.events, types.map((ty) => (
            <Link key={ty} href={createHref} className={menuItem}>{t.home.cards[ty]}</Link>
          )))}
          {dropdown(t.nav.services, (
            <>
              <Link href="/vendors" className={menuItem}>{t.nav.vendors}</Link>
              <Link href="/pricing" className={menuItem}>{t.nav.pricing}</Link>
              <BusinessButton className={menuItem}>{t.nav.business}</BusinessButton>
            </>
          ))}
          <Link href="#contact" className={navItem}>{t.nav.contact}</Link>
        </nav>
        <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-2">
          {languageSwitch("hidden md:flex")}
          {/* min-w-0 + shrink: truncates instead of pushing the buttons. */}
          {session && greetName ? (
            <AccountMenu
              className="min-w-0 shrink"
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
              <Link href={homeFor(session.role)} className="hidden h-10 items-center rounded-full border border-[#c8a86c] bg-[#faf8f4] px-5 text-sm text-[#212421] transition hover:border-[#5d1a29] hover:bg-[#5d1a29] hover:text-[#faf8f4] sm:inline-flex">
                {panelLabel}
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonVariants({ variant: "ghost", className: "h-11 px-3" })}>
                {t.nav.login}
              </Link>
              <Link href="/register" className="hidden h-10 items-center rounded-full border border-[#c8a86c] bg-[#faf8f4] px-5 text-sm text-[#212421] transition hover:border-[#5d1a29] hover:bg-[#5d1a29] hover:text-[#faf8f4] sm:inline-flex">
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
