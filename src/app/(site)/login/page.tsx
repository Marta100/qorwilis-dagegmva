import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { googleEnabled } from "@/lib/google";
import { homeFor } from "@/lib/jwt";
import { Card, CardContent } from "@/components/ui/card";
import { getI18n } from "@/lib/i18n/server";
import { LoginForm } from "@/components/auth-forms";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const session = await getSession();
  if (session) redirect(homeFor(session.role));
  const { t } = await getI18n();
  const { next, error } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  return (
    <div className="mx-auto max-w-xl px-4 py-14 sm:py-20">
      <h1 className="mb-8 text-center text-4xl font-semibold">{t.auth.loginTitle}</h1>
      <Card>
        <CardContent>
        <LoginForm next={nextPath} google={{ enabled: googleEnabled(), error: typeof error === "string" ? error : undefined }} />
        </CardContent>
      </Card>
    </div>
  );
}
