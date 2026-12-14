"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb, isId } from "@/lib/data";
import { assertRole, getSession } from "@/lib/auth";
import { getI18n } from "@/lib/i18n/server";
import { recomputeRating } from "@/lib/rating";
import type { FormState } from "./auth";

export async function toggleFavorite(vendorId: string) {
  const s = await assertRole("couple");
  if (!isId(vendorId)) return;
  const db = await getDb();
  const user = await db.users.findById(s.userId);
  if (!user) return;
  const favorites = user.favorites.includes(vendorId)
    ? user.favorites.filter((f) => f !== vendorId)
    : [...user.favorites, vendorId];
  await db.users.update({ _id: s.userId }, { favorites });
  revalidatePath(`/vendors/${vendorId}`);
  revalidatePath("/dashboard/favorites");
}

export async function submitReview(vendorId: string, _: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getI18n();
  const s = await getSession();
  if (!s || s.role !== "couple") return { error: t.vendor.loginToReview };
  const parsed = z
    .object({ rating: z.coerce.number().int().min(1).max(5), text: z.string().trim().max(2000) })
    .safeParse({ rating: formData.get("rating"), text: formData.get("text") ?? "" });
  if (!parsed.success || !isId(vendorId)) return { error: t.common.error };

  const db = await getDb();
  if (!(await db.vendors.findOne({ _id: vendorId, status: "approved" }))) return { error: t.vendor.notFound };
  const existing = await db.reviews.findOne({ vendor: vendorId, user: s.userId });
  if (existing) {
    await db.reviews.update({ _id: existing._id }, { rating: parsed.data.rating, text: parsed.data.text, userName: s.name });
  } else {
    await db.reviews.insert({
      vendor: vendorId,
      user: s.userId,
      userName: s.name,
      rating: parsed.data.rating,
      text: parsed.data.text,
      hidden: false,
    });
  }
  await recomputeRating(vendorId);
  revalidatePath(`/vendors/${vendorId}`);
  return { ok: true };
}
