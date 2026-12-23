import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { setSessionCookie } from "@/lib/auth";
import { createGoogleUser, findUserByEmail, findUserByGoogleId } from "@/lib/dataService";
import { isDuplicateKey } from "@/lib/data/mongo";
import { GOOGLE_COOKIE, GOOGLE_COOKIE_PATH, googleEnabled, googleProfile, googleRedirectUri } from "@/lib/google";
import { homeFor, safeNext } from "@/lib/jwt";
import { getOrigin } from "@/lib/origin";

const pendingSchema = z.object({
  state: z.string().min(1),
  verifier: z.string().min(1),
  role: z.enum(["host", "vendor"]).nullable().catch(null),
  next: z.string().nullable().catch(null),
});

function readPending(raw: string | undefined) {
  try {
    return pendingSchema.parse(JSON.parse(raw ?? ""));
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const store = await cookies();
  const pending = readPending(store.get(GOOGLE_COOKIE)?.value);
  store.delete({ name: GOOGLE_COOKIE, path: GOOGLE_COOKIE_PATH });

  const { searchParams } = request.nextUrl;
  if (searchParams.get("error") === "access_denied") redirect("/login"); // the user pressed Cancel
  const code = searchParams.get("code");
  if (!googleEnabled() || !pending || !code || searchParams.get("state") !== pending.state) redirect("/login?error=google");

  const profile = await googleProfile(code, pending.verifier, googleRedirectUri(await getOrigin())).catch((e) => {
    console.error("[google]", e instanceof Error ? e.message : e);
    return null;
  });
  if (!profile) redirect("/login?error=google");

  let user = await findUserByGoogleId(profile.googleId);
  if (!user) {
    // Password sign-ups never confirm their email, so linking by email could hand this person an account someone else opened.
    if (await findUserByEmail(profile.email)) redirect("/login?error=google_email");
    // The account type can't be changed later, so a new user coming from the login page picks it first.
    if (!pending.role) redirect("/register?error=google_new");
    user = await createGoogleUser({ ...profile, role: pending.role }).catch((e) => {
      if (isDuplicateKey(e)) return null;
      throw e;
    });
    if (!user) redirect("/login?error=google_email");
  }
  await setSessionCookie({ userId: user._id, role: user.role, name: user.name });
  redirect(safeNext(pending.next, homeFor(user.role)));
}
