import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { googleEnabled } from "@/lib/google";
import { homeFor } from "@/lib/jwt";
import { getI18n } from "@/lib/i18n/server";
import { RegisterForm } from "@/components/auth-forms";

export default async function RegisterPage({ searchParams }: PageProps<"/register">) {
  const session = await getSession();
  if (session) redirect(homeFor(session.role));
  const { t } = await getI18n();
  const { role, featured, error } = await searchParams;
  const isVendor = role === "vendor";
  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="mb-6 text-center text-3xl font-semibold">{t.auth.registerTitle}</h1>
      <div className="rounded-2xl border bg-card p-6 shadow-sm">
        <RegisterForm defaultRole={isVendor ? "vendor" : "host"} next={isVendor && featured === "1" ? "/vendor-panel?featured=1" : undefined} google={{ enabled: googleEnabled(), error: typeof error === "string" ? error : undefined }} />
      </div>
    </div>
  );
}
