"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertRole } from "@/lib/auth";
import { CITIES } from "@/lib/config";
import { getDb } from "@/lib/data";
import { getI18n } from "@/lib/i18n/server";
import type { FormState } from "./auth";

const optUrl = z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(1000)]);
const optNum = z.union([z.literal(""), z.coerce.number().int().min(0).max(1_000_000)]);
const phone = z.string().trim().max(30).regex(/^[+\d\s()-]*$/);

const VendorInput = z.object({
  name: z.string().trim().min(1).max(100),
  category: z.string().min(1).max(60),
  city: z.string().refine((c) => CITIES.some((x) => x.id === c)),
  priceFrom: optNum,
  capacity: optNum,
  phone,
  whatsapp: phone,
  viber: phone,
  address: z.string().trim().max(200),
  mapUrl: optUrl,
  descKa: z.string().trim().min(1).max(5000),
  descEn: z.string().trim().max(5000),
  descRu: z.string().trim().max(5000),
  photos: z.array(z.url({ protocol: /^https$/ }).max(1000)).max(12),
});
export type VendorInput = z.infer<typeof VendorInput>;

export async function saveVendorProfile(input: VendorInput): Promise<FormState> {
  const s = await assertRole("vendor");
  const { t } = await getI18n();
  const parsed = VendorInput.safeParse(input);
  if (!parsed.success) return { error: t.vendorPanel.required };
  const d = parsed.data;
  const db = await getDb();
  if (!(await db.categories.findOne({ slug: d.category }))) return { error: t.vendorPanel.required };

  const fields = {
    name: d.name,
    category: d.category,
    city: d.city,
    priceFrom: d.priceFrom === "" ? undefined : d.priceFrom,
    capacity: d.capacity === "" ? undefined : d.capacity,
    phone: d.phone,
    whatsapp: d.whatsapp,
    viber: d.viber,
    address: d.address,
    mapUrl: d.mapUrl,
    description: { ka: d.descKa, en: d.descEn, ru: d.descRu },
    photos: d.photos,
    // Every change goes back to admin review.
    status: "pending" as const,
    rejectReason: undefined,
    updatedAt: new Date().toISOString(),
  };
  const existing = await db.vendors.findOne({ owner: s.userId });
  if (existing) await db.vendors.update({ _id: existing._id }, fields);
  else await db.vendors.insert({ ...fields, owner: s.userId, ratingAvg: 0, ratingCount: 0, isDemo: false });
  revalidatePath("/vendor-panel");
  revalidatePath("/vendors");
  return { ok: true };
}
