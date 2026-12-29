"use server";
import bcrypt from "bcryptjs";
import { timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { createUser, findUserByEmail, getUser, setUserPhoto, unusedImages } from "@/lib/dataService";
import { deleteImages } from "@/lib/upload";
import { isDuplicateKey } from "@/lib/data/mongo";
import { clearSessionCookie, getSession, setSessionCookie } from "@/lib/auth";
import { homeFor, safeNext } from "@/lib/jwt";
import { rateLimited } from "@/lib/rate-limit";
import { getI18n } from "@/lib/i18n/server";
import { LOCALE_COOKIE, isLocale } from "@/lib/i18n";

export type FormState = { error?: string; ok?: boolean; message?: string; field?: "email" } | undefined;

function sameText(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function register(_: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getI18n();
  if (await rateLimited("register")) return { error: t.auth.tooMany };
  const schema = z.object({
    name: z.string().trim().min(1, t.auth.nameRequired).max(100),
    // Trim + lowercase first, so " Name@Mail.com " matches the stored address.
    email: z.string().trim().toLowerCase().pipe(z.email(t.auth.invalidEmail).max(200)),
    password: z.string().min(8, t.auth.passwordMin).max(200),
    role: z.enum(["host", "vendor"]),
  });
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? t.common.error };
  const { name, password, role, email } = parsed.data;

  if (await findUserByEmail(email)) return { error: t.auth.emailTaken, field: "email" };
  // The unique email index catches two sign-ups with the same email racing past the check above.
  const user = await createUser({ name, email, passwordHash: await bcrypt.hash(password, 10), role }).catch((e) => {
    if (isDuplicateKey(e)) return null;
    throw e;
  });
  if (!user) return { error: t.auth.emailTaken, field: "email" };
  await setSessionCookie({ userId: user._id, role, name });
  redirect(safeNext(formData.get("next"), homeFor(role)));
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getI18n();
  if (await rateLimited("login")) return { error: t.auth.tooMany };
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

export async function logout() {
  await clearSessionCookie();
  redirect("/");
}

/** Removes the signed-in user's own profile photo. */
export async function removeProfilePhoto() {
  const s = await getSession();
  const user = s && s.role !== "admin" ? await getUser(s.userId) : null;
  if (!user) return { ok: false };
  if (user.photoUrl) {
    await setUserPhoto(user._id, undefined);
    after(async () => deleteImages(await unusedImages([user.photoUrl])));
    revalidatePath("/", "layout");
  }
  return { ok: true };
}

export async function setLanguage(formData: FormData) {
  const lang = formData.get("lang");
  if (isLocale(lang)) {
    (await cookies()).set(LOCALE_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  }
}
