"use server";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";
import { getDb } from "@/lib/data";
import { clearSessionCookie, setSessionCookie } from "@/lib/auth";
import { homeFor } from "@/lib/jwt";
import { getI18n } from "@/lib/i18n/server";
import { LOCALE_COOKIE, isLocale } from "@/lib/i18n";
import { newWedding } from "@/lib/wedding";

export type FormState = { error?: string; ok?: boolean } | undefined;

function safeNext(next: unknown, fallback: string) {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

export async function register(_: FormState, formData: FormData): Promise<FormState> {
  const { t, locale } = await getI18n();
  const schema = z.object({
    name: z.string().trim().min(1, t.auth.nameRequired).max(100),
    email: z.email(t.auth.invalidEmail).max(200),
    password: z.string().min(8, t.auth.passwordMin).max(200),
    role: z.enum(["couple", "vendor"]),
  });
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? t.common.error };
  const { name, password, role } = parsed.data;
  const email = parsed.data.email.toLowerCase();

  const db = await getDb();
  if (await db.users.findOne({ email })) return { error: t.auth.emailTaken };

  const user = await db.users.insert({ name, email, passwordHash: await bcrypt.hash(password, 10), role, favorites: [] });
  if (role === "couple") await db.weddings.insert(newWedding(user._id, locale));
  await setSessionCookie({ userId: user._id, role, name });
  redirect(homeFor(role));
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getI18n();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const db = await getDb();
  const user = await db.users.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return { error: t.auth.invalid };
  await setSessionCookie({ userId: user._id, role: user.role, name: user.name });
  redirect(safeNext(formData.get("next"), homeFor(user.role)));
}

export async function logout() {
  await clearSessionCookie();
  redirect("/");
}

export async function setLanguage(formData: FormData) {
  const lang = formData.get("lang");
  if (isLocale(lang)) {
    (await cookies()).set(LOCALE_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  }
}
