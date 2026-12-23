import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { GOOGLE_COOKIE, GOOGLE_COOKIE_PATH, googleAuthUrl, googleEnabled, googleRedirectUri } from "@/lib/google";
import { getOrigin } from "@/lib/origin";
import { rateLimited } from "@/lib/rate-limit";

/** Starts Google sign-in. `role` comes from the register form; the login page sends none. */
export async function GET(request: NextRequest) {
  if (!googleEnabled()) redirect("/login?error=google");
  if (await rateLimited("google")) redirect("/login?error=too_many");
  const { searchParams } = request.nextUrl;
  const state = randomBytes(24).toString("base64url");
  const verifier = randomBytes(32).toString("base64url");
  (await cookies()).set(
    GOOGLE_COOKIE,
    JSON.stringify({ state, verifier, role: searchParams.get("role"), next: searchParams.get("next") }),
    { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: GOOGLE_COOKIE_PATH, maxAge: 600 },
  );
  redirect(googleAuthUrl(googleRedirectUri(await getOrigin()), state, verifier));
}
