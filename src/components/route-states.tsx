"use client";
import { useEffect } from "react";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";

/** Shared body for error.tsx files: plain message plus a retry. */
export function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useI18n();
  useEffect(() => console.error(error), [error]);
  return (
    <div role="alert" className="mx-auto max-w-md rounded-2xl border bg-card p-6 text-center shadow-sm">
      <h2 className="text-xl font-semibold">{t.common.errorTitle}</h2>
      <p className="mt-2 text-muted-foreground">{t.common.errorText}</p>
      <Button type="button" className="mt-5 h-11 rounded-full px-6" onClick={retry}>
        {t.common.retry}
      </Button>
    </div>
  );
}

/** Shared body for loading.tsx files. */
export function RouteLoading() {
  const { t } = useI18n();
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-muted-foreground">
      <span className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" aria-hidden />
      {t.common.loading}
    </div>
  );
}
