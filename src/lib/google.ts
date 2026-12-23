import { createHash } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";

/** Short-lived cookie that ties Google's reply to the browser that started the sign-in. */
export const GOOGLE_COOKIE = "google_oauth";
export const GOOGLE_COOKIE_PATH = "/api/auth/google";
export const googleRedirectUri = (origin: string) => `${origin}/api/auth/google/callback`;

/** The button is hidden until both keys are set. */
export const googleEnabled = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export function googleAuthUrl(redirectUri: string, state: string, verifier: string) {
  return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    prompt: "select_account",
  })}`;
}

const jwks = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

/** Trades the one-time code for a verified Google identity. Throws on any failure. */
export async function googleProfile(code: string, verifier: string, redirectUri: string) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({
      code,
      code_verifier: verifier,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  // Google's error code only (e.g. invalid_client); never the request, which holds the secret.
  if (!res.ok) throw new Error(`Google token exchange: ${res.status} ${(await res.json().catch(() => null))?.error ?? ""}`);
  const { id_token } = (await res.json()) as { id_token: string };
  const { payload } = await jwtVerify(id_token, jwks, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: process.env.GOOGLE_CLIENT_ID!,
  });
  if (!payload.sub || typeof payload.email !== "string" || payload.email_verified !== true) throw new Error("Google account has no verified email");
  const email = payload.email.toLowerCase();
  return { googleId: payload.sub, email, name: String(payload.name || email.split("@")[0]).slice(0, 100) };
}
