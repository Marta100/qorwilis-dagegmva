"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertRole } from "@/lib/auth";
import { PLAN_IDS, type PlanId } from "@/lib/config";
import { isId, setPlan, setReviewHidden as hideReview, setVendorFeatured, setVendorStatus, upsertCategory } from "@/lib/dataService";

function id(formData: FormData) {
  const v = String(formData.get("id"));
  if (!isId(v)) throw new Error("Bad id");
  return v;
}

function done() {
  revalidatePath("/admin");
  revalidatePath("/vendors");
  revalidatePath("/");
}

export async function approveVendor(formData: FormData) {
  await assertRole("admin");
  await setVendorStatus(id(formData), "approved");
  done();
}

export async function rejectVendor(formData: FormData) {
  await assertRole("admin");
  await setVendorStatus(id(formData), "rejected", String(formData.get("reason") ?? "").trim().slice(0, 300));
  done();
}

export async function setFeatured(formData: FormData) {
  await assertRole("admin");
  await setVendorFeatured(id(formData), formData.get("featured") === "true");
  done();
}

export async function setEventPlan(formData: FormData) {
  await assertRole("admin");
  const plan = formData.get("plan") as PlanId;
  if (!PLAN_IDS.includes(plan)) return;
  const eventId = id(formData);
  await setPlan(eventId, plan);
  done();
  revalidatePath(`/dashboard/${eventId}`, "layout");
}

export async function setReviewHidden(formData: FormData) {
  await assertRole("admin");
  await hideReview(id(formData), formData.get("hidden") === "true");
  done();
}

export async function addCategory(formData: FormData) {
  await assertRole("admin");
  const parsed = z
    .object({
      slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,40}$/),
      icon: z.string().trim().max(8),
      ka: z.string().trim().min(1).max(60),
      en: z.string().trim().max(60),
      ru: z.string().trim().max(60),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { slug, icon, ka, en, ru } = parsed.data;
  await upsertCategory({ slug, icon: icon || "✨", name: { ka, en, ru } });
  done();
}
