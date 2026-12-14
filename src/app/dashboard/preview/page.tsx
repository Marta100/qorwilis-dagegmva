import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { PLANS } from "@/lib/config";
import { getI18n } from "@/lib/i18n/server";
import { getMyWedding } from "@/lib/wedding";
import { InvitationView } from "@/components/invitation-view";
import { buttonVariants } from "@/components/ui/button";

export default async function PreviewPage() {
  const s = await requireRole("couple");
  const [{ t, locale }, w] = await Promise.all([getI18n(), getMyWedding(s.userId)]);
  return (
    <div className="-mx-4 overflow-hidden rounded-xl border md:mx-0">
      <div className="flex justify-end border-b bg-background p-2">
        <Link href="/dashboard/wedding" className={buttonVariants({ variant: "outline", size: "sm" })}>
          ← {t.common.edit}
        </Link>
      </div>
      <InvitationView
        w={w}
        t={t}
        locale={locale}
        preview
        showVideo={PLANS[w.plan].video}
        guest={{ token: "preview00", guestName: t.invite.previewGuest, maxPeople: 2, status: "pending", attending: 0 }}
      />
    </div>
  );
}
