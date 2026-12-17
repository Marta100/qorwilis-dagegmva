import { Lock } from "lucide-react";
import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";
import { buttonVariants } from "@/components/ui/button";

/** Locked PRO feature card with an upgrade button. */
export async function ProLock({ eventId, title, text, icon, children }: { eventId: string; title: string; text: string; icon: React.ReactNode; children?: React.ReactNode }) {
  const { t } = await getI18n();
  return (
    <section className="relative overflow-hidden rounded-2xl border-2 border-gold/60 bg-gradient-to-br from-champagne/80 to-card p-6 shadow-sm">
      <span className="absolute right-4 top-4 rounded-full bg-gold px-3 py-1 text-xs font-bold text-gold-foreground">{t.common.pro}</span>
      <div className="text-primary">{icon}</div>
      <h2 className="mt-2 text-xl font-semibold">{title}</h2>
      <p className="mt-1 flex max-w-lg gap-1.5 text-sm text-muted-foreground"><Lock aria-hidden className="mt-0.5 size-4 shrink-0" /> {text}</p>
      {children}
      <Link href={`/dashboard/${eventId}/plan`} className={buttonVariants({ className: "mt-5 h-11 rounded-full px-6" })}>{t.common.upgrade}</Link>
    </section>
  );
}
