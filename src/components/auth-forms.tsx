"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { login, register } from "@/app/actions/auth";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function LoginForm({ next }: { next?: string }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div className="space-y-1.5">
        <Label htmlFor="email">{t.auth.email}</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">{t.auth.password}</Label>
        <Input id="password" name="password" type="password" required autoComplete="current-password" />
      </div>
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" className="h-10 w-full" disabled={pending}>
        {pending ? t.common.loading : t.auth.submitLogin}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {t.auth.noAccount}{" "}
        <Link href="/register" className="text-primary underline">
          {t.nav.register}
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ defaultRole }: { defaultRole: "couple" | "vendor" }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(register, undefined);
  const [role, setRole] = useState(defaultRole);
  return (
    <form action={action} className="space-y-4">
      <fieldset className="space-y-1.5">
        <legend className="mb-1.5 text-sm font-medium">{t.auth.iAm}</legend>
        <div className="grid grid-cols-2 gap-2">
          {(["couple", "vendor"] as const).map((r) => (
            <label
              key={r}
              className={cn(
                "cursor-pointer rounded-lg border p-3 text-center text-sm transition",
                role === r ? "border-primary bg-accent font-medium" : "hover:bg-muted",
              )}
            >
              <input
                type="radio"
                name="role"
                value={r}
                checked={role === r}
                onChange={() => setRole(r)}
                className="sr-only"
              />
              {r === "couple" ? `💍 ${t.auth.roleCouple}` : `🏪 ${t.auth.roleVendor}`}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="space-y-1.5">
        <Label htmlFor="name">{t.auth.name}</Label>
        <Input
          id="name"
          name="name"
          required
          placeholder={role === "couple" ? t.auth.namePlaceholderCouple : t.auth.namePlaceholderVendor}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="email">{t.auth.email}</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">{t.auth.password}</Label>
        <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
      </div>
      {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" className="h-10 w-full" disabled={pending}>
        {pending ? t.common.loading : t.auth.submitRegister}
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        {t.auth.haveAccount}{" "}
        <Link href="/login" className="text-primary underline">
          {t.nav.login}
        </Link>
      </p>
    </form>
  );
}
