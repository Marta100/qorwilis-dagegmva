import Link from "next/link";
import { BRAND, LOCALES } from "@/lib/config";
import { getSession } from "@/lib/auth";
import { homeFor } from "@/lib/jwt";
import { getI18n } from "@/lib/i18n/server";
import { logout, setLanguage } from "@/app/actions/auth";
import { buttonVariants } from "@/components/ui/button";
import { BusinessButton } from "@/components/business-modal";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("font-heading text-2xl font-semibold tracking-wide text-primary", className)}>
      {BRAND.name}
      <span className="text-gold">.</span>
    </Link>
  );
}

export async function SiteHeader() {
  const [{ t, locale }, session] = await Promise.all([getI18n(), getSession()]);
  const panelLabel =
    session?.role === "admin" ? t.nav.admin : session?.role === "vendor" ? t.nav.vendorPanel : t.nav.dashboard;
  const links = (
    <>
      <Link href="/vendors" className="hover:text-primary">{t.nav.vendors}</Link>
      <Link href="/pricing" className="hover:text-primary">{t.nav.pricing}</Link>
      <BusinessButton className="hover:text-primary">{t.nav.business}</BusinessButton>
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
            "min-w-10 rounded-full px-2 py-2 uppercase",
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
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Logo />
        <nav className="hidden items-center gap-5 text-sm md:flex">{links}</nav>
        <div className="ml-auto flex items-center gap-2">
          {languageSwitch("hidden sm:flex")}
          {session ? (
            <>
              <Link href={homeFor(session.role)} className={buttonVariants({ className: "h-10 rounded-full px-4" })}>
                {panelLabel}
              </Link>
              <form action={logout} className="hidden sm:block">
                <button className={buttonVariants({ variant: "ghost", className: "h-10" })}>{t.nav.logout}</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonVariants({ size: "sm", variant: "ghost" })}>
                {t.nav.login}
              </Link>
              <Link href="/register" className={cn(buttonVariants({ size: "sm" }), "hidden rounded-full px-3 sm:inline-flex")}>
                {t.nav.register}
              </Link>
            </>
          )}
          {/* Phones: language and logout live in a small menu so the header never overflows. */}
          <details className="group relative sm:hidden">
            <summary
              aria-label={t.nav.menu}
              className="flex size-10 cursor-pointer list-none items-center justify-center rounded-full border bg-card text-muted-foreground [&::-webkit-details-marker]:hidden"
            >
              <svg viewBox="0 0 24 24" aria-hidden className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </summary>
            <div className="absolute right-0 top-12 z-50 w-48 space-y-2 rounded-2xl border bg-card p-3 shadow-lg">
              {languageSwitch("w-full justify-between")}
              {session && (
                <form action={logout}>
                  <button className={buttonVariants({ variant: "ghost", className: "h-10 w-full justify-start" })}>{t.nav.logout}</button>
                </form>
              )}
            </div>
          </details>
        </div>
      </div>
      <nav className="flex gap-5 overflow-x-auto border-t px-4 py-2 text-sm md:hidden">{links}</nav>
    </header>
  );
}
