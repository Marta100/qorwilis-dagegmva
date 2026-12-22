"use client";
import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { login, register } from "@/app/actions/auth";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { keepValues } from "@/components/event-forms";

/** Password field with a show/hide eye button; type="button" so it never submits the form. */
function PasswordInput(props: React.ComponentProps<"input">) {
  const { t } = useI18n();
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} className="h-10 pr-11" />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? t.auth.hidePassword : t.auth.showPassword}
        aria-pressed={show}
        aria-controls={props.id}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
      >
        {show ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
      </button>
    </div>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <div className="space-y-1.5">
        <Label htmlFor="email">{t.auth.email}</Label>
        <Input id="email" name="email" type="email" required autoComplete="email" className="h-10" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">{t.auth.password}</Label>
        <PasswordInput id="password" name="password" required autoComplete="current-password" />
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
  const emailError = state?.field === "email";
  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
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
        <Input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          className="h-10"
          aria-invalid={emailError || undefined}
          aria-describedby={emailError ? "email-error" : undefined}
        />
        {emailError && <p id="email-error" role="alert" className="text-sm text-destructive">{state?.error}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">{t.auth.password}</Label>
        <PasswordInput id="password" name="password" required minLength={8} autoComplete="new-password" />
      </div>
      {state?.error && !emailError && <p className="text-sm text-destructive">{state.error}</p>}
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
