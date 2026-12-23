"use client";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { useEffect } from "react";
import { useI18n } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";

/** Shared body for error.tsx files: plain message plus a retry. */
export function RouteError({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useI18n();
  useEffect(() => console.error(error), [error]);
  return (
    <Card role="alert" className="mx-auto max-w-xl text-center"><CardContent>
      <h2 className="text-2xl font-semibold">{t.common.errorTitle}</h2>
      <p className="mt-2 text-muted-foreground">{t.common.errorText}</p>
      <Button type="button" className="mt-5" onClick={retry}>
        {t.common.retry}
      </Button>
    </CardContent></Card>
  );
}

/** Shared body for loading.tsx files. */
export function RouteLoading() {
  const { t } = useI18n();
  return (
    <div role="status" className="flex items-center justify-center gap-4 py-24 text-lg text-muted-foreground">
      <Spinner role="presentation" aria-label={undefined} aria-hidden />
      {t.common.loading}
    </div>
  );
}
