"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertRole, getSession } from "@/lib/auth";
import { getVendor, isId, toggleFavorite as toggleFav, upsertReview } from "@/lib/dataService";
import { getI18n } from "@/lib/i18n/server";
import type { FormState } from "./auth";

export async function toggleFavorite(vendorId: string) {
  const s = await assertRole("host");
  if (!isId(vendorId)) return { ok: false };
  await toggleFav(s.userId, vendorId);
  revalidatePath(`/vendors/${vendorId}`);
  revalidatePath("/dashboard/favorites");
  return { ok: true };
}

export async function submitReview(vendorId: string, _: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getI18n();
  const s = await getSession();
  if (!s || s.role !== "host") return { error: t.vendor.loginToReview };
  const parsed = z
    .object({ rating: z.coerce.number().int().min(1).max(5), text: z.string().trim().max(2000) })
    .safeParse({ rating: formData.get("rating"), text: formData.get("text") ?? "" });
  if (!parsed.success || !isId(vendorId)) return { error: t.common.error };
  const v = await getVendor(vendorId);
  if (!v || v.status !== "approved") return { error: t.vendor.notFound };
  await upsertReview(vendorId, { id: s.userId, name: s.name }, parsed.data.rating, parsed.data.text);
  revalidatePath(`/vendors/${vendorId}`);
  return { ok: true };
}
