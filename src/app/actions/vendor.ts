"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { assertRole } from "@/lib/auth";
import { CITIES } from "@/lib/config";
import { getVendorByOwner, listCategories, requestFeatured, saveVendorProfile as save, unusedImages } from "@/lib/dataService";
import { deleteImages } from "@/lib/upload";
import { fmt } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { normFacebook, normInstagram, normWebsite } from "@/lib/vendor-links";
import type { FormState } from "./auth";

const optUrl = z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(1000)]);
const image = z.union([z.string().regex(/^\/(files|mock)\/[\w.-]+$/), z.url({ protocol: /^https$/ }).max(1000)]);
const optNum = z.union([z.literal(""), z.coerce.number().int().min(0).max(1_000_000)]);
const phone = z.string().trim().max(30).regex(/^[+\d\s()-]*$/);

const VendorInput = z.object({
  name: z.string().trim().min(1).max(100),
  category: z.string().min(1).max(60),
  city: z.string().refine((c) => CITIES.some((x) => x.id === c)),
  priceFrom: optNum,
  priceTo: optNum,
  capacity: optNum,
  phone,
  whatsapp: phone,
  viber: phone,
  instagram: z.string().trim().max(120),
  website: z.string().trim().max(300),
  facebook: z.string().trim().max(300),
  address: z.string().trim().max(200),
  mapUrl: optUrl,
  shortKa: z.string().trim().min(1).max(160),
  shortEn: z.string().trim().max(160),
  descKa: z.string().trim().min(1).max(5000),
  descEn: z.string().trim().max(5000),
  coverUrl: z.union([z.literal(""), image]),
  photos: z.array(image).max(12),
  services: z.array(z.object({ name: z.string().trim().min(1).max(120), price: z.number().min(0).max(1_000_000) })).max(30),
});
export type VendorInput = z.infer<typeof VendorInput>;

export async function saveVendorProfile(input: VendorInput): Promise<FormState> {
  const s = await assertRole("vendor");
  const { t } = await getI18n();
  const parsed = VendorInput.safeParse(input);
  if (!parsed.success) return { error: t.vendorPanel.required };
  const d = parsed.data;
  if (!(await listCategories()).some((c) => c.slug === d.category)) return { error: t.vendorPanel.required };
  const num = (v: number | "") => (v === "" ? undefined : v);
  // All three links are optional; whatever is filled in must be a real link.
  const website = normWebsite(d.website), facebook = normFacebook(d.facebook), instagram = normInstagram(d.instagram);
  const bad = website === null ? t.vendorPanel.website : facebook === null ? t.vendorPanel.facebook : instagram === null ? t.vendorPanel.instagram : "";
  if (bad) return { error: fmt(t.vendorPanel.linkInvalid, { field: bad }) };

  const before = await getVendorByOwner(s.userId);
  await save(s.userId, {
    name: d.name,
    category: d.category,
    city: d.city,
    priceFrom: num(d.priceFrom),
    priceTo: num(d.priceTo),
    capacity: num(d.capacity),
    phone: d.phone,
    whatsapp: d.whatsapp,
    viber: d.viber,
    instagram: instagram || undefined,
    website: website || undefined,
    facebook: facebook || undefined,
    address: d.address,
    mapUrl: d.mapUrl || undefined,
    short: { ka: d.shortKa, en: d.shortEn },
    description: { ka: d.descKa, en: d.descEn },
    coverUrl: d.coverUrl || d.photos[0],
    photos: d.photos,
    services: d.services,
  });
  // Photos taken off the profile; the ones still on it count as used.
  if (before) after(async () => deleteImages(await unusedImages([before.coverUrl, ...before.photos])));
  revalidatePath("/vendor-panel");
  revalidatePath("/vendors");
  return { ok: true };
}

export async function requestFeaturedAction(requested: boolean) {
  const s = await assertRole("vendor");
  await requestFeatured(s.userId, requested);
  revalidatePath("/vendor-panel");
  revalidatePath("/admin", "layout");
}
