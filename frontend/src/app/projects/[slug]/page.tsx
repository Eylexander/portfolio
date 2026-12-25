import { Metadata } from "next";
import { notFound } from "next/navigation";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import { getArticle, hasToken } from "@/lib/server-api";
import { MotionArticle } from "@/components/Motion";
import { getLocale, getTranslations } from "next-intl/server";
import { Locale } from "@/i18n";
import Link from "next/link";
import { Edit2, ExternalLink } from "lucide-react";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await getArticle((await params).slug);
  if (!article) return {};

  const locale = (await getLocale()) as Locale;
  const title = article.title?.[locale] || article.title?.["en-US"];
  const description = article.snippet?.[locale] || article.snippet?.["en-US"];
  return {
    title,
    description,
    openGraph: { type: "article", title, description, images: article.cover_image || undefined },
  };
}

export default async function ArticlePage({ params }: Props) {
  const article = await getArticle((await params).slug);
  if (!article) notFound();

  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("Projects");
  const isAdmin = await hasToken();
  // Dates are stored as midnight UTC on the 1st: any other zone could show the wrong month.
  const dateFormat = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
  const title = article.title?.[locale] || article.title?.["en-US"] || t("untitled");

  return (
    <div className="min-h-screen relative overflow-hidden">

      <MotionArticle
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="pt-28 pb-24 px-4 sm:px-6 lg:px-8 relative z-10"
      >
        <div className="max-w-2xl mx-auto">
          {/* Cover */}
          {article.cover_image && (
            <a
              href={article.cover_image}
              target="_blank"
              rel="noopener noreferrer"
              className="group block w-full h-56 md:h-80 overflow-hidden rounded-xl mb-10 
               border border-border/50 bg-secondary/30 
               shadow-sm hover:shadow-md hover:border-primary/20 
               transition-all duration-300 cursor-pointer relative"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={article.cover_image}
                alt={title}
                className="w-full h-full object-contain"
              />
            </a>
          )}

          {/* Header */}
          <header className="mb-10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-4 flex-1">
                {article.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {article.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 text-xs font-medium rounded-md bg-secondary text-secondary-foreground tracking-wide"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
                <h1 className="text-4xl md:text-5xl font-black text-foreground leading-tight tracking-tight break-words">
                  {title}
                </h1>
              </div>
              {isAdmin && (
                <Link
                  href={`/admin/articles/${article.id}`}
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-primary/10 text-primary hover:bg-primary/20 rounded-lg transition-colors w-fit"
                >
                  <Edit2 size={14} />
                  {t("edit")}
                </Link>
              )}
            </div>
            <div className="flex items-center gap-4 flex-wrap">
              <time className="text-sm text-muted-foreground">
                {dateFormat.format(new Date(article.project_date || article.created_at))}
                {article.project_end_date && (
                  <> &ndash; {dateFormat.format(new Date(article.project_end_date))}</>
                )}
              </time>
              {article.external_link && (
                <a 
                  href={article.external_link} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-all shadow-sm group"
                >
                  <ExternalLink size={13} className="transition-transform group-hover:scale-110" />
                  {t("externalLink")}
                </a>
              )}
            </div>
          </header>

          {/* Divider */}
          <div className="h-px w-full bg-border mb-10" />

          {/* Content */}
          <div className="prose prose-neutral dark:prose-invert prose-sm md:prose-base max-w-none
            prose-headings:font-black prose-headings:tracking-tight prose-headings:scroll-mt-24
            prose-a:text-primary prose-a:no-underline hover:prose-a:underline
            prose-blockquote:border-l-primary prose-blockquote:text-muted-foreground
            prose-img:rounded-lg prose-img:shadow-sm prose-img:mx-auto
          ">
            <MarkdownRenderer content={article.content?.[locale] || article.content?.["en-US"] || ""} />
          </div>

          {/* Legal Footer */}
          <div className="mt-20 pt-8 border-t border-border text-center">
            <p className="text-xs text-muted-foreground">
              &copy; {new Date().getFullYear()} eylexander. {t("rights")}
            </p>
          </div>
        </div>
      </MotionArticle>
    </div>
  );
}
