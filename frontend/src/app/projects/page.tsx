import { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getArticles } from "@/lib/server-api";
import ProjectsView from "./ProjectsView";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Projects");
  return { title: t("title"), description: t("subtitle") };
}

export default async function ProjectsPage() {
  return <ProjectsView {...await getArticles()} />;
}
