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
    <footer id="contact" className="on-dark mt-24 scroll-mt-24 bg-background text-foreground print:hidden">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1.4fr]">
        <div className="space-y-3">
          <p className="font-display text-[2.25rem] leading-none">{BRAND.name}</p>
          <p className="text-muted-foreground">{t.footer.tagline}</p>
        </div>
        <div className="-mx-4 flex flex-col items-start">
          <Link href="/vendors" className={link}>{t.nav.vendors}</Link>
          <Link href="/pricing" className={link}>{t.nav.pricing}</Link>
          <BusinessButton variant="ghost" className="px-4">{t.nav.business}</BusinessButton>
        </div>
        <div>
          <p className="font-heading text-xl">{t.nav.contact}</p>
          <a href="mailto:gogidzenatia5@gmail.com" className={cn(link, "-mx-4 mt-1 break-all text-left")}>gogidzenatia5@gmail.com</a>
        </div>
        <p className="border-t pt-6 text-sm text-muted-foreground md:col-span-3">© {new Date().getFullYear()} {t.footer.rights}</p>
      </div>
    </footer>
  );
}
