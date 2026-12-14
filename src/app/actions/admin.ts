"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertRole } from "@/lib/auth";
import { PLAN_IDS, type PlanId } from "@/lib/config";
import { getDb, isId } from "@/lib/data";
import { recomputeRating } from "@/lib/rating";

async function admin() {
  await assertRole("admin");
  return getDb();
}

function id(formData: FormData) {
  const v = String(formData.get("id"));
  if (!isId(v)) throw new Error("Bad id");
  return v;
}

function done() {
  revalidatePath("/admin");
  revalidatePath("/vendors");
}

export async function approveVendor(formData: FormData) {
  const db = await admin();
  await db.vendors.update({ _id: id(formData) }, { status: "approved", rejectReason: undefined });
  done();
}

export async function rejectVendor(formData: FormData) {
  const db = await admin();
  const reason = String(formData.get("reason") ?? "").trim().slice(0, 300);
  await db.vendors.update({ _id: id(formData) }, { status: "rejected", rejectReason: reason });
  done();
}

export async function setWeddingPlan(formData: FormData) {
  const db = await admin();
  const plan = formData.get("plan") as PlanId;
  if (!PLAN_IDS.includes(plan)) return;
  await db.weddings.update({ _id: id(formData) }, { plan, planRequest: undefined });
  done();
}

export async function setReviewHidden(formData: FormData) {
  const db = await admin();
  const reviewId = id(formData);
  const r = await db.reviews.findById(reviewId);
  if (!r) return;
  await db.reviews.update({ _id: reviewId }, { hidden: formData.get("hidden") === "true" });
  await recomputeRating(r.vendor);
  done();
}

export async function addCategory(formData: FormData) {
  const db = await admin();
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
  const fields = { icon: icon || "✨", name: { ka, en, ru } };
  if (await db.categories.findOne({ slug })) await db.categories.update({ slug }, fields);
  else await db.categories.insert({ slug, order: 100, ...fields });
  done();
  revalidatePath("/");
}
