"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/lib/data";
import { getI18n } from "@/lib/i18n/server";
import { rsvpOpen } from "@/lib/wedding";

export type RsvpState = { error?: string; ok?: boolean } | undefined;

const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{8,32}$/);

async function loadInvitation(token: string) {
  if (!tokenSchema.safeParse(token).success) return null;
  const db = await getDb();
  const inv = await db.invitations.findOne({ token });
  if (!inv) return null;
  const wedding = await db.weddings.findById(inv.wedding);
  return wedding ? { db, inv, wedding } : null;
}

export async function submitRsvp(token: string, _: RsvpState, formData: FormData): Promise<RsvpState> {
  const { t } = await getI18n();
  const data = await loadInvitation(token);
  if (!data) return { error: t.invite.notFound };
  const { db, inv, wedding } = data;
  if (!rsvpOpen(wedding)) return { error: t.invite.deadlinePassed };

  const parsed = z
    .object({
      status: z.enum(["yes", "no"]),
      attending: z.coerce.number().int().min(1).max(inv.maxPeople),
      message: z.string().trim().max(1000),
    })
    .safeParse({
      status: formData.get("status"),
      attending: formData.get("attending") || 1,
      message: formData.get("message") ?? "",
    });
  if (!parsed.success) return { error: t.common.error };

  await db.invitations.update(
    { _id: inv._id },
    {
      status: parsed.data.status,
      attending: parsed.data.status === "yes" ? parsed.data.attending : 0,
      message: parsed.data.message,
      respondedAt: new Date().toISOString(),
    },
  );
  revalidatePath(`/i/${token}`);
  return { ok: true };
}

export async function submitGiftNote(token: string, _: RsvpState, formData: FormData): Promise<RsvpState> {
  const { t } = await getI18n();
  const data = await loadInvitation(token);
  if (!data || !data.wedding.kulabaEnabled || !data.wedding.iban) return { error: t.invite.notFound };
  const parsed = z
    .object({
      amount: z.union([z.literal(""), z.coerce.number().min(0).max(1_000_000)]),
      message: z.string().trim().max(1000),
    })
    .safeParse({ amount: formData.get("amount") ?? "", message: formData.get("message") ?? "" });
  if (!parsed.success) return { error: t.common.error };
  const { amount, message } = parsed.data;
  if (amount === "" && !message) return { error: t.common.error };

  await data.db.invitations.update(
    { _id: data.inv._id },
    { giftAmount: amount === "" ? undefined : amount, giftMessage: message, giftAt: new Date().toISOString() },
  );
  return { ok: true };
}
