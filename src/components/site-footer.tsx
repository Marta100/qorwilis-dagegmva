import Link from "next/link";
import { BusinessButton } from "@/components/business-modal";
import { buttonVariants } from "@/components/ui/button";
import { BRAND } from "@/lib/config";
import { cn } from "@/lib/utils";
import { getI18n } from "@/lib/i18n/server";

export async function SiteFooter() {
  const { t } = await getI18n();
  const link = buttonVariants({ variant: "ghost", className: "px-4" });
  return (
    <footer id="contact" className="mt-20 scroll-mt-24 border-t border-[#e6dac4] bg-[#efece4]/70 print:hidden">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 py-12 text-sm text-muted-foreground sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1.5">
          <p className="font-display text-[2rem] leading-none text-[#80642f]">{BRAND.name}</p>
          <p className="text-base">{t.footer.tagline}</p>
          <p>© {new Date().getFullYear()} {t.footer.rights}</p>
        </div>
        <div className="-mx-4 flex flex-col items-start sm:flex-row sm:flex-wrap sm:items-center">
          <Link href="/vendors" className={link}>{t.nav.vendors}</Link>
          <Link href="/pricing" className={link}>{t.nav.pricing}</Link>
          <BusinessButton variant="ghost" className="px-4">{t.nav.business}</BusinessButton>
          <a href="mailto:gogidzenatia5@gmail.com" className={cn(link, "break-all text-left")}>{t.nav.contact}: gogidzenatia5@gmail.com</a>
        </div>
      </div>
    </footer>
  );
}
