import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { googleEnabled } from "@/lib/google";
import { homeFor } from "@/lib/jwt";
import { AuthPanel } from "@/components/auth-panel";
import { getI18n } from "@/lib/i18n/server";
import { RegisterForm } from "@/components/auth-forms";

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const session = await getSession();
  if (session) redirect(homeFor(session.role));
  const { t } = await getI18n();
  const { role, featured, error } = await searchParams;
  const isVendor = role === "vendor";
  return (
    <AuthPanel title={t.auth.registerTitle}>
      <RegisterForm defaultRole={isVendor ? "vendor" : "host"} next={isVendor && featured === "1" ? "/vendor-panel?featured=1" : undefined} google={{ enabled: googleEnabled(), error: typeof error === "string" ? error : undefined }} />
    </AuthPanel>
  );
}
