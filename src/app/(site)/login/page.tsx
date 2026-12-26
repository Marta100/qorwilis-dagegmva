import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { googleEnabled } from "@/lib/google";
import { homeFor } from "@/lib/jwt";
import { AuthPanel } from "@/components/auth-panel";
import { getI18n } from "@/lib/i18n/server";
import { LoginForm } from "@/components/auth-forms";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const session = await getSession();
  if (session) redirect(homeFor(session.role));
  const { t } = await getI18n();
  const { next, error } = await searchParams;
  const nextPath = typeof next === "string" ? next : undefined;
  return (
    <AuthPanel title={t.auth.loginTitle}>
      <LoginForm next={nextPath} google={{ enabled: googleEnabled(), error: typeof error === "string" ? error : undefined }} />
    </AuthPanel>
  );
}
