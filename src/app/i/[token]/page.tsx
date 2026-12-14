import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PLANS } from "@/lib/config";
import { getDb } from "@/lib/data";
import { getI18n } from "@/lib/i18n/server";
import { InvitationView } from "@/components/invitation-view";

async function load(token: string) {
  if (!/^[A-Za-z0-9_-]{8,32}$/.test(token)) return null;
  const db = await getDb();
  const inv = await db.invitations.findOne({ token });
  if (!inv) return null;
  const w = await db.weddings.findById(inv.wedding);
  if (!w) return null;
  // Never send the couple's private planning data to guests.
  return { inv, w: { ...w, budget: [], checklist: [], planRequest: undefined } };
}

export async function generateMetadata({ params }: PageProps<"/i/[token]">): Promise<Metadata> {
  const data = await load((await params).token);
  if (!data) return {};
  const title = `${data.w.partner1} & ${data.w.partner2}`;
  return {
    title,
    robots: { index: false, follow: false },
    openGraph: { title, images: data.w.coverUrl ? [data.w.coverUrl] : [] },
  };
}

export default async function InvitationPage({ params }: PageProps<"/i/[token]">) {
  const { token } = await params;
  const [data, { t, locale }] = await Promise.all([load(token), getI18n()]);
  if (!data) notFound();
  const { inv, w } = data;
  return (
    <InvitationView
      w={w}
      t={t}
      locale={locale}
      showVideo={PLANS[w.plan].video}
      guest={{
        token: inv.token,
        guestName: inv.guestName,
        maxPeople: inv.maxPeople,
        status: inv.status,
        attending: inv.attending,
        message: inv.message,
        giftAt: inv.giftAt,
      }}
    />
  );
}
