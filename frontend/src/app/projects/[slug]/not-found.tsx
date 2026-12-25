import { useTranslations } from "next-intl";

export default function ArticleNotFound() {
  const t = useTranslations("Projects");
  return (
    <div className="min-h-screen flex items-center justify-center text-muted-foreground text-sm">{t("notFound")}</div>
  );
}
