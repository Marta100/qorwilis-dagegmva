import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { googleEnabled } from "@/lib/google";
import { homeFor } from "@/lib/jwt";
import { getI18n } from "@/lib/i18n/server";
import { LoginForm } from "@/components/auth-forms";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const session = await getSession();
  if (session) redirect(homeFor(session.role));
  const { t } = await getI18n();
  const { next, error } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  return (
    <div className="mx-auto max-w-sm px-4 py-14">
      <h1 className="mb-6 text-center text-3xl font-semibold">{t.auth.loginTitle}</h1>
      <div className="rounded-2xl border bg-card p-6 shadow-sm">
        <LoginForm next={nextPath} google={{ enabled: googleEnabled(), error: typeof error === "string" ? error : undefined }} />
      </div>
    </div>
  );
}
