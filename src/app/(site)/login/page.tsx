import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { homeFor } from "@/lib/jwt";
import { getI18n } from "@/lib/i18n/server";
import { DemoLogin, LoginForm } from "@/components/auth-forms";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const session = await getSession();
  if (session) redirect(homeFor(session.role));
  const { t } = await getI18n();
  const { next, demo } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  return (
    <div className="mx-auto max-w-sm px-4 py-14">
      <h1 className="mb-6 text-center text-3xl font-semibold">{t.auth.loginTitle}</h1>
      <div className="rounded-2xl border bg-card p-6 shadow-sm">
        {demo === "missing" && <p className="mb-4 rounded-lg bg-terracotta-soft p-3 text-sm">{t.auth.demoMissing}</p>}
        <DemoLogin next={nextPath} />
        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          {t.auth.or}
          <span className="h-px flex-1 bg-border" />
        </div>
        <LoginForm next={nextPath} />
      </div>
    </div>
  );
}
