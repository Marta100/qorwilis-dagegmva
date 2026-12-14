"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertRole } from "@/lib/auth";
import { PLANS, PLAN_IDS, TEMPLATES, type PlanId } from "@/lib/config";
import { getDb, isId, newId, type WeddingDoc } from "@/lib/data";
import { getI18n } from "@/lib/i18n/server";
import { fromDateInput, getMyWedding } from "@/lib/wedding";
import type { FormState } from "./auth";

const httpsUrl = z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(1000)]);

const WeddingInput = z.object({
  partner1: z.string().trim().max(60),
  partner2: z.string().trim().max(60),
  date: z.string().max(10),
  template: z.enum(TEMPLATES),
  coverUrl: httpsUrl,
  welcomeText: z.string().trim().max(1000),
  schedule: z
    .array(
      z.object({
        time: z.string().max(5),
        title: z.string().trim().max(80),
        place: z.string().trim().max(120),
        mapUrl: httpsUrl,
      }),
    )
    .max(10),
  rsvpDeadline: z.string().max(10),
  kulabaEnabled: z.boolean(),
  iban: z.string().max(40),
  bankName: z.string().trim().max(60),
  accountHolder: z.string().trim().max(100),
  videoUrl: httpsUrl,
});
export type WeddingInput = z.infer<typeof WeddingInput>;

/** Loads the current couple's wedding and applies a change to it. */
async function updateMine(change: (w: WeddingDoc) => Partial<WeddingDoc> | null) {
  const s = await assertRole("couple");
  const w = await getMyWedding(s.userId);
  const set = change(w);
  if (set) await (await getDb()).weddings.update({ _id: w._id }, set);
}

export async function saveWedding(input: WeddingInput): Promise<FormState> {
  const s = await assertRole("couple");
  const { t } = await getI18n();
  const parsed = WeddingInput.safeParse(input);
  if (!parsed.success) return { error: t.common.error };
  const d = parsed.data;

  const iban = d.iban.replace(/\s+/g, "").toUpperCase();
  if (iban && !/^GE\d{2}[A-Z]{2}\d{16}$/.test(iban)) return { error: t.wedding.ibanInvalid };

  const w = await getMyWedding(s.userId);
  await (await getDb()).weddings.update(
    { _id: w._id },
    {
      partner1: d.partner1,
      partner2: d.partner2,
      date: fromDateInput(d.date),
      template: d.template,
      coverUrl: d.coverUrl || undefined,
      welcomeText: d.welcomeText,
      schedule: d.schedule.filter((i) => i.title || i.time),
      rsvpDeadline: fromDateInput(d.rsvpDeadline, true),
      kulabaEnabled: d.kulabaEnabled,
      iban: iban || undefined,
      bankName: d.bankName,
      accountHolder: d.accountHolder,
      // Video is a premium feature: ignore it on the free plan.
      videoUrl: PLANS[w.plan].video ? d.videoUrl || undefined : w.videoUrl,
    },
  );
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

// ---------- Invitations ----------

export async function createInvitation(_: FormState, formData: FormData): Promise<FormState> {
  const s = await assertRole("couple");
  const { t } = await getI18n();
  const parsed = z
    .object({ guestName: z.string().trim().min(1).max(100), maxPeople: z.coerce.number().int().min(1).max(20) })
    .safeParse({ guestName: formData.get("guestName"), maxPeople: formData.get("maxPeople") });
  if (!parsed.success) return { error: t.common.error };

  const db = await getDb();
  const w = await getMyWedding(s.userId);
  if (!w.partner1 || !w.date) return { error: t.guests.setupFirst };
  const used = await db.invitations.count({ wedding: w._id });
  if (used >= PLANS[w.plan].limit) return { error: t.guests.limitReached };

  await db.invitations.insert({
    wedding: w._id,
    token: randomBytes(9).toString("base64url"),
    guestName: parsed.data.guestName,
    maxPeople: parsed.data.maxPeople,
    status: "pending",
    attending: 0,
  });
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function deleteInvitation(formData: FormData) {
  const s = await assertRole("couple");
  const id = String(formData.get("id"));
  if (!isId(id)) return;
  const w = await getMyWedding(s.userId);
  await (await getDb()).invitations.remove({ _id: id, wedding: w._id });
  revalidatePath("/dashboard", "layout");
}

// ---------- Plan ----------

export async function requestPlan(formData: FormData) {
  const plan = formData.get("plan") as PlanId;
  if (!PLAN_IDS.includes(plan) || plan === "free") return;
  await updateMine((w) =>
    PLANS[plan].limit > PLANS[w.plan].limit ? { planRequest: { plan, requestedAt: new Date().toISOString() } } : null,
  );
  revalidatePath("/dashboard/plan");
}

export async function cancelPlanRequest() {
  await updateMine(() => ({ planRequest: undefined }));
  revalidatePath("/dashboard/plan");
}

// ---------- Budget ----------

const money = z.coerce.number().min(0).max(10_000_000);

export async function addBudgetItem(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim().slice(0, 80);
  if (!title) return;
  const planned = money.safeParse(formData.get("planned") || 0);
  await updateMine((w) => ({
    budget: [...w.budget, { _id: newId(), title, planned: planned.success ? planned.data : 0, spent: 0 }],
  }));
  revalidatePath("/dashboard/budget");
}

export async function updateBudgetItem(formData: FormData) {
  const id = String(formData.get("id"));
  const planned = money.safeParse(formData.get("planned") || 0);
  const spent = money.safeParse(formData.get("spent") || 0);
  if (!planned.success || !spent.success) return;
  await updateMine((w) => ({
    budget: w.budget.map((b) => (b._id === id ? { ...b, planned: planned.data, spent: spent.data } : b)),
  }));
  revalidatePath("/dashboard/budget");
}

export async function deleteBudgetItem(formData: FormData) {
  const id = String(formData.get("id"));
  await updateMine((w) => ({ budget: w.budget.filter((b) => b._id !== id) }));
  revalidatePath("/dashboard/budget");
}

// ---------- Checklist ----------

export async function addTask(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim().slice(0, 120);
  const m = z.coerce.number().int().min(0).max(24).safeParse(formData.get("monthsBefore") || 0);
  if (!title) return;
  await updateMine((w) => ({
    checklist: [...w.checklist, { _id: newId(), title, monthsBefore: m.success ? m.data : 0, done: false }],
  }));
  revalidatePath("/dashboard", "layout");
}

export async function toggleTask(formData: FormData) {
  const id = String(formData.get("id"));
  const done = formData.get("done") === "true";
  await updateMine((w) => ({ checklist: w.checklist.map((c) => (c._id === id ? { ...c, done } : c)) }));
  revalidatePath("/dashboard", "layout");
}

export async function deleteTask(formData: FormData) {
  const id = String(formData.get("id"));
  await updateMine((w) => ({ checklist: w.checklist.filter((c) => c._id !== id) }));
  revalidatePath("/dashboard", "layout");
}
