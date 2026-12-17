"use client";
import { PartyPopper, Store } from "lucide-react";
import { useActionState, useState } from "react";
import Link from "next/link";
import { demoLogin, login, register } from "@/app/actions/auth";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** One-click sign-in to the mock accounts from scripts/seed.ts. */
export function DemoLogin({ next }: { next?: string }) {
  const { t } = useI18n();
  return (
    <form action={demoLogin} className="space-y-2">
      <p className="text-center text-sm font-medium">{t.auth.demoTitle}</p>
      <input type="hidden" name="next" value={next ?? ""} />
      <div className="grid grid-cols-2 gap-2">
        <Button type="submit" name="role" value="host" variant="secondary" className="h-auto min-h-11 whitespace-normal rounded-full py-2">
          <PartyPopper aria-hidden className="size-4" /> {t.auth.demoHost}
        </Button>
        <Button type="submit" name="role" value="vendor" variant="secondary" className="h-auto min-h-11 whitespace-normal rounded-full py-2">
          <Store aria-hidden className="size-4" /> {t.auth.demoVendor}
        </Button>
      </div>
      {/* Google sign-in comes later; user records already support more providers. */}
      <Button type="button" variant="outline" disabled className="h-10 w-full rounded-full">
        G · {t.auth.google}
      </Button>
    </form>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div className="space-y-1.5">
        <Label htmlFor="email">{t.auth.email}</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" className="h-10" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">{t.auth.password}</Label>
        <Input id="password" name="password" type="password" required autoComplete="current-password" className="h-10" />
      </div>
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" className="h-10 w-full rounded-full" disabled={pending}>
        {pending ? t.common.loading : t.auth.submitLogin}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {t.auth.noAccount}{" "}
        <Link href="/register" className="text-primary underline">{t.nav.register}</Link>
      </p>
    </form>
  );
}

export function RegisterForm({ defaultRole, next }: { defaultRole: "host" | "vendor"; next?: string }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(register, undefined);
  const [role, setRole] = useState(defaultRole);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <fieldset className="space-y-1.5">
        <legend className="mb-1.5 text-sm font-medium">{t.auth.iAm}</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["host", "vendor"] as const).map((r) => (
            <label
              key={r}
              className={cn(
                "cursor-pointer rounded-xl border p-3 text-center text-sm transition",
                role === r ? "border-primary bg-champagne font-medium" : "hover:bg-muted",
              )}
            >
              <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="sr-only" />
              {r === "host" ? t.auth.roleHost : t.auth.roleVendor}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="space-y-1.5">
        <Label htmlFor="name">{t.auth.name}</Label>
        <Input id="name" name="name" required className="h-10" placeholder={role === "host" ? t.auth.namePlaceholderHost : t.auth.namePlaceholderVendor} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="email">{t.auth.email}</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" className="h-10" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">{t.auth.password}</Label>
        <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="h-10" />
      </div>
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" className="h-10 w-full rounded-full" disabled={pending}>
        {pending ? t.common.loading : t.auth.submitRegister}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {t.auth.haveAccount}{" "}
        <Link href="/login" className="text-primary underline">{t.nav.login}</Link>
      </p>
    </form>
  );
}
