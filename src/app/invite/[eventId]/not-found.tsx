import { Mail } from "lucide-react";
import Link from "next/link";
import { getI18n } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <Mail aria-hidden className="mx-auto size-12 text-primary" strokeWidth={1.5} />
      <p className="text-lg">{t.invite.notFound}</p>
      <Link href="/" className="text-primary underline">←</Link>
    </div>
  );
}
