import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export type SessionRole = "host" | "vendor" | "admin";
export type Session = { userId: string; role: SessionRole; name: string };

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw new Error("JWT_SECRET must be set and at least 32 characters long.");
  return new TextEncoder().encode(s);
}

export async function signSession(session: Session) {
  return new SignJWT({ role: session.role, name: session.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(session.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secret());
}

export async function verifySession(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"] });
    const role = payload.role as SessionRole;
    if (!payload.sub || !["host", "vendor", "admin"].includes(role)) return null;
    return { userId: payload.sub, role, name: String(payload.name ?? "") };
  } catch {
    return null;
  }
}

export function homeFor(role: SessionRole) {
  return role === "admin" ? "/admin" : role === "vendor" ? "/vendor-panel" : "/dashboard";
}

/** Only paths on this site. Parsed like a browser would, so "/\\evil.com" can't leave it. */
export function safeNext(next: unknown, fallback: string) {
  const base = "http://local";
  return typeof next === "string" && next.startsWith("/") && URL.canParse(next, base) && new URL(next, base).origin === base ? next : fallback;
}
