import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getUser } from "./dataService";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession, verifySession, type Session, type SessionRole } from "./jwt";

/**
 * The signed-in user, once per request. Role and name come from the stored account, not the cookie: a role changed or an account
 * deleted in the admin panel counts at once. "admin" is the account from the environment variables.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const s = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!s || s.userId === "admin") return s;
  const user = await getUser(s.userId);
  return user && { userId: user._id, role: user.role, name: user.name };
});

export async function setSessionCookie(session: Session) {
  const token = await signSession(session);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/** For pages: redirects to login when there is no session with the given role. */
export async function requireRole(role: SessionRole): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.role !== role) redirect("/");
  return s;
}

/** For server actions / route handlers: throws instead of redirecting. */
export async function assertRole(role: SessionRole): Promise<Session> {
  const s = await getSession();
  if (!s || s.role !== role) throw new Error("Unauthorized");
  return s;
}
