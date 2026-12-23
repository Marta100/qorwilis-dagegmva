"use client";
import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { login, register } from "@/app/actions/auth";
import { useI18n } from "@/lib/i18n/client";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel, FieldLegend, FieldSeparator, FieldSet } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { keepValues } from "@/components/event-forms";

/** Password field with a show/hide eye button; type="button" so it never submits the form. */
function PasswordInput(props: React.ComponentProps<"input">) {
  const { t } = useI18n();
  const [show, setShow] = useState(false);
  return (
    <InputGroup>
      <InputGroupInput {...props} type={show ? "text" : "password"} />
      <InputGroupAddon align="inline-end">
      <InputGroupButton
        size="icon-sm"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? t.auth.hidePassword : t.auth.showPassword}
        aria-pressed={show}
        aria-controls={props.id}
      >
        {show ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
      </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  );
}

/** "Continue with Google" plus the message Google's callback sent back. A plain link: <Link> would prefetch the redirect. */
function GoogleSignIn({ enabled, error, role, next }: GoogleProps & { role?: "host" | "vendor"; next?: string }) {
  const { t } = useI18n();
  const message = { google: t.auth.googleFailed, google_email: t.auth.googleEmailTaken, google_new: t.auth.googleNew, too_many: t.auth.tooMany }[error ?? ""];
  const query = new URLSearchParams({ ...(role && { role }), ...(next && { next }) });
  return (
    <>
      {message && <FieldError>{message}</FieldError>}
      {enabled && (
        <>
          <a href={`/api/auth/google?${query}`} className={cn(buttonVariants({ variant: "outline" }), "w-full border-input bg-white")}>
            <svg aria-hidden viewBox="0 0 48 48" className="size-5">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
            </svg>
            {t.auth.google}
          </a>
          <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">{t.auth.or}</FieldSeparator>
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
    <form onSubmit={keepValues(action)} className="space-y-6">
      <Input type="hidden" name="next" value={next ?? ""} />
      <GoogleSignIn {...google} next={next} />
      <Field>
        <FieldLabel htmlFor="email">{t.auth.email}</FieldLabel>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </Field>
      <Field>
        <FieldLabel htmlFor="password">{t.auth.password}</FieldLabel>
        <PasswordInput id="password" name="password" required autoComplete="current-password" />
      </Field>
      <FieldError>{state?.error}</FieldError>
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? t.common.loading : t.auth.submitLogin}
      </Button>
      <p className="text-center text-muted-foreground">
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
    <form onSubmit={keepValues(action)} className="space-y-6">
      <Input type="hidden" name="next" value={next ?? ""} />
      <Input type="hidden" name="role" value={role} />
      <FieldSet>
        <FieldLegend variant="label">{t.auth.iAm}</FieldLegend>
        <RadioGroup value={role} onValueChange={(v) => setRole(v as typeof role)} className="sm:grid-cols-2">
          {(["host", "vendor"] as const).map((r) => (
            <FieldLabel key={r} className={cn("w-full cursor-pointer items-center gap-3 rounded-xl border p-4 transition", role === r ? "border-primary bg-champagne" : "hover:bg-muted")}>
              <RadioGroupItem value={r} />
              {r === "host" ? t.auth.roleHost : t.auth.roleVendor}
            </FieldLabel>
          ))}
        </RadioGroup>
      </FieldSet>
      <GoogleSignIn {...google} role={role} next={next} />
      <Field>
        <FieldLabel htmlFor="name">{t.auth.name}</FieldLabel>
        <Input id="name" name="name" required placeholder={role === "host" ? t.auth.namePlaceholderHost : t.auth.namePlaceholderVendor} />
      </Field>
      <Field>
        <FieldLabel htmlFor="email">{t.auth.email}</FieldLabel>
        <Input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          aria-invalid={emailError || undefined}
          aria-describedby={emailError ? "email-error" : undefined}
        />
        {emailError && <FieldError id="email-error">{state?.error}</FieldError>}
      </Field>
      <Field>
        <FieldLabel htmlFor="password">{t.auth.password}</FieldLabel>
        <PasswordInput id="password" name="password" required minLength={8} autoComplete="new-password" />
      </Field>
      {!emailError && <FieldError>{state?.error}</FieldError>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? t.common.loading : t.auth.submitRegister}
      </Button>
      <p className="text-center text-muted-foreground">
        {t.auth.haveAccount}{" "}
        <Link href="/login" className="text-primary underline">{t.nav.login}</Link>
      </p>
    </form>
  );
}
