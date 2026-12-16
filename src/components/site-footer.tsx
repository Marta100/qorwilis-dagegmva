import Link from "next/link";
import { BRAND } from "@/lib/config";
import { getI18n } from "@/lib/i18n/server";

export async function SiteFooter() {
  const { t } = await getI18n();
  return (
    <footer className="mt-16 border-t bg-card/60 print:hidden">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <p>
          <span className="font-heading text-base text-primary">{BRAND.name}</span> — {t.footer.tagline}
          <span className="ml-2 opacity-70">© {new Date().getFullYear()} {t.footer.rights}</span>
        </p>
        <div className="flex gap-4">
          <Link href="/vendors">{t.nav.vendors}</Link>
          <Link href="/pricing">{t.nav.pricing}</Link>
          <Link href="/register?role=vendor">{t.nav.business}</Link>
        </div>
      </div>
    </footer>
  );
}
