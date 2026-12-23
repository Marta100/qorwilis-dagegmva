import { ArrowLeft, Mail } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <Mail aria-hidden className="mx-auto size-16 text-primary" strokeWidth={1.5} />
      <p className="text-2xl">{t.invite.notFound}</p>
      <Link href="/" aria-label={t.nav.home} className={buttonVariants({ variant: "outline" })}><ArrowLeft aria-hidden /> {t.nav.home}</Link>
    </div>
  );
}
