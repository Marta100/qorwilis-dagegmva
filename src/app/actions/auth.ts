"use server";
import bcrypt from "bcryptjs";
import { timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";
import { createUser, findUserByEmail } from "@/lib/dataService";
import { clearSessionCookie, setSessionCookie } from "@/lib/auth";
import { homeFor } from "@/lib/jwt";
import { getI18n } from "@/lib/i18n/server";
import { LOCALE_COOKIE, isLocale } from "@/lib/i18n";

export type FormState = { error?: string; ok?: boolean; message?: string } | undefined;

// Mock accounts from scripts/seed.ts; used by the "demo sign-in" buttons.
const DEMO_ACCOUNTS = { host: "host@gvewvie.test", vendor: "vendor@gvewvie.test" } as const;

function safeNext(next: unknown, fallback: string) {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}

function sameText(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function register(_: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getI18n();
  const schema = z.object({
    name: z.string().trim().min(1, t.auth.nameRequired).max(100),
    email: z.email(t.auth.invalidEmail).max(200),
    password: z.string().min(8, t.auth.passwordMin).max(200),
    role: z.enum(["host", "vendor"]),
  });
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? t.common.error };
  const { name, password, role, email } = parsed.data;

  if (await findUserByEmail(email)) return { error: t.auth.emailTaken };
  const user = await createUser({ name, email, passwordHash: await bcrypt.hash(password, 10), role });
  await setSessionCookie({ userId: user._id, role, name });
  redirect(safeNext(formData.get("next"), homeFor(role)));
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getI18n();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  // The admin account lives in environment variables, not in data.json.
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword && email === adminEmail) {
    if (!sameText(password, adminPassword)) return { error: t.auth.invalid };
    await setSessionCookie({ userId: "admin", role: "admin", name: "Admin" });
    redirect("/admin");
  }

  const user = await findUserByEmail(email);
  if (!user?.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) return { error: t.auth.invalid };
  await setSessionCookie({ userId: user._id, role: user.role, name: user.name });
  redirect(safeNext(formData.get("next"), homeFor(user.role)));
}

/** One-click sign-in to a mock account, so the app can be tried without registering. */
export async function demoLogin(formData: FormData) {
  const role = formData.get("role") === "vendor" ? "vendor" : "host";
  const user = await findUserByEmail(DEMO_ACCOUNTS[role]);
  if (!user || !user.isDemo) redirect("/login?demo=missing");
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
