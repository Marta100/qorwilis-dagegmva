import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { getI18n } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-5 px-4 py-24 text-center sm:px-6">
      <h1 className="text-4xl font-normal">{t.common.notFoundTitle}</h1>
      <p className="text-muted-foreground">{t.common.notFoundText}</p>
      <Link href="/" className={buttonVariants()}><ArrowLeft aria-hidden /> {t.nav.home}</Link>
    </div>
  );
}
