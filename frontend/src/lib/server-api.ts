import { cache } from "react";
import { cookies } from "next/headers";
import { AboutData, Article, ArticleSummary } from "@/types";

// Server-side only: inside Docker the API is not at the address the browser uses.
const API_URL = process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function apiFetch(path: string, token?: string) {
  const res = await fetch(`${API_URL}/api/v1${path}`, {
    cache: "no-store",
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    signal: AbortSignal.timeout(5000),
  });
  if (res.status >= 500) throw new Error(`API ${path} answered ${res.status}`);
  return res;
}

const getToken = async () => (await cookies()).get("token")?.value;

/** Only decides whether to show edit links; the API checks the token itself. */
export const hasToken = async () => !!(await getToken());

export async function getArticles(): Promise<{ articles: ArticleSummary[]; isAdmin: boolean }> {
  const token = await getToken();
  let res = token ? await apiFetch("/admin/articles", token) : null;
  const isAdmin = !!res?.ok;
  if (!res?.ok) res = await apiFetch("/articles"); // visitor, or expired login
  const articles: Article[] = (await res.json()) || [];
  // The cards don't show the content, so don't send it to the browser.
  return { articles: articles.map((article) => ({ ...article, content: undefined })), isAdmin };
}

// cache(): generateMetadata and the page share one request.
export const getArticle = cache(async (slug: string): Promise<Article | null> => {
  // Route params arrive URL-encoded.
  const res = await apiFetch(`/articles/${encodeURIComponent(decodeURIComponent(slug))}`, await getToken());
  return res.ok ? res.json() : null;
});

export async function getAboutData(): Promise<AboutData> {
  const res = await apiFetch("/about");
  if (!res.ok) throw new Error(`API /about answered ${res.status}`);
  return res.json();
}
