import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession, type SessionRole } from "@/lib/jwt";

const PROTECTED: { prefix: string; role: SessionRole }[] = [
  { prefix: "/dashboard", role: "couple" },
  { prefix: "/vendor-panel", role: "vendor" },
  { prefix: "/admin", role: "admin" },
];

// Optimistic check only; every page and server action verifies the session again.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const rule = PROTECTED.find((r) => pathname === r.prefix || pathname.startsWith(r.prefix + "/"));
  if (!rule) return NextResponse.next();

  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (session.role !== rule.role) return NextResponse.redirect(new URL("/", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/vendor-panel/:path*", "/admin/:path*"],
};
