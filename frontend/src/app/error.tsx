"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { startTransition } from "react";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const t = useTranslations("Error");
  const router = useRouter();

  // reset() alone would re-render the failed server response
  const retry = () => startTransition(() => { router.refresh(); reset(); });

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-muted-foreground text-sm">
      <p>{t("title")}</p>
      <button onClick={retry} className="text-primary hover:underline">{t("retry")}</button>
    </div>
  );
}
