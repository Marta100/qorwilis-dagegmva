import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Lock } from "lucide-react";
import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { buttonVariants } from "@/components/ui/button";

/** Locked PRO feature card with an upgrade button. */
export async function ProLock({ eventId, title, text, icon, children }: { eventId: string; title: string; text: string; icon: React.ReactNode; children?: React.ReactNode }) {
  const { t } = await getI18n();
  return (
    <Card className="relative border-2 border-gold/60 bg-gradient-to-br from-champagne/80 to-card"><CardContent>
      <Badge variant="gold" className="absolute right-6 top-6">{t.common.pro}</Badge>
      <div className="text-primary">{icon}</div>
      <h2 className="mt-4 text-2xl font-semibold">{title}</h2>
      <p className="mt-1 flex max-w-2xl gap-2.5 text-muted-foreground"><Lock aria-hidden className="mt-1 size-5 shrink-0" /> {text}</p>
      {children}
      <Link href={`/dashboard/${eventId}/plan`} className={buttonVariants({ className: "mt-8" })}>{t.common.upgrade}</Link>
    </CardContent></Card>
  );
}
