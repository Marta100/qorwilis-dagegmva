import { unstable_rethrow } from "next/navigation";
import { startTransition, useActionState } from "react";
import type { FormState } from "@/app/actions/auth";
import { useI18n } from "@/lib/i18n/client";

/** Resolves to `fallback` when the connection drops or the server fails, instead of replacing the page (and what was typed) with the error screen. Redirects still pass through. */
export async function orElse<T, F>(p: Promise<T>, fallback: F): Promise<T | F> {
  try {
    return await p;
  } catch (e) {
    unstable_rethrow(e);
    return fallback;
  }
}

/** useActionState for forms: a lost connection becomes an ordinary form error. */
export function useFormAction(action: (prev: FormState, fd: FormData) => Promise<FormState>) {
  const { t } = useI18n();
  return useActionState((prev: FormState, fd: FormData): Promise<FormState> => orElse(action(prev, fd), { error: t.upload.network }), undefined);
}

/**
 * Submits through the action without React's automatic form reset,
 * so what the user typed stays in the fields after saving or after an error.
 */
export function keepValues(action: (fd: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
}
