"use client";
import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { login, register } from "@/app/actions/auth";
import { useI18n } from "@/lib/i18n/client";
import { Button, buttonVariants } from "@/components/ui/button";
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

/** "Continue with Google" plus the message Google's callback sent back. A plain link: <Link> would prefetch the redirect. */
function GoogleSignIn({ enabled, error, role, next }: GoogleProps & { role?: "host" | "vendor"; next?: string }) {
  const { t } = useI18n();
  const message = { google: t.auth.googleFailed, google_email: t.auth.googleEmailTaken, google_new: t.auth.googleNew }[error ?? ""];
  const query = new URLSearchParams({ ...(role && { role }), ...(next && { next }) });
  return (
    <>
      {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
      {enabled && (
        <>
          <a href={`/api/auth/google?${query}`} className={cn(buttonVariants({ variant: "outline" }), "h-10 w-full gap-2.5 rounded-full border-input bg-white")}>
            <svg aria-hidden viewBox="0 0 48 48" className="size-4.5">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
            </svg>
            {t.auth.google}
          </a>
          <p className="flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">{t.auth.or}</p>
        </>
      )}
    </>
  );
}

type GoogleProps = { enabled: boolean; error?: string };

export function LoginForm({ next, google }: { next?: string; google: GoogleProps }) {
  const { t } = useI18n();
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form onSubmit={keepValues(action)} className="space-y-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <GoogleSignIn {...google} next={next} />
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

export function RegisterForm({ defaultRole, next, google }: { defaultRole: "host" | "vendor"; next?: string; google: GoogleProps }) {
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
      <GoogleSignIn {...google} role={role} next={next} />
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
