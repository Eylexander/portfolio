import { Metadata } from "next";
import { MotionDiv } from "@/components/Motion";
import { getLocale, getTranslations } from "next-intl/server";
import { Fragment } from "react";
import { getAboutData, hasToken } from "@/lib/server-api";
import { Locale } from "@/i18n";
import Link from "next/link";
import { Edit, ExternalLink } from "lucide-react";
import { pageStagger as stagger, pageFadeUp as fadeUp } from "@/lib/animations";

const experienceSections = [
  { field: "experiences", titleField: "experience_title", fallback: "experience" },
  { field: "associative_experiences", titleField: "associative_title", fallback: "associative" },
  { field: "education_experiences", titleField: "education_title", fallback: "education" },
] as const;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Navigation");
  return { title: t("about") };
}

export default async function AboutPage() {
  const data = await getAboutData();
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("About");
  const isAdmin = await hasToken();

  return (
    <div className="min-h-screen relative overflow-hidden">

      <main className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 flex flex-col items-center overflow-hidden relative z-10">
        <MotionDiv
          className="max-w-3xl w-full space-y-14"
          variants={stagger}
          initial="hidden"
          animate="visible"
        >
          {/* Header */}
          <MotionDiv
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-6"
            variants={fadeUp}
          >
            <div className="space-y-6">
              <h1 className="text-4xl md:text-5xl font-black tracking-tight text-foreground leading-none">
                {data.title?.[locale]}<span className="text-primary">.</span>
              </h1>
            </div>

            {isAdmin && (
              <div className="flex items-center gap-3">
                <Link
                  href="/admin/about"
                  className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm"
                >
                  <Edit size={16} />
                  <span className="hidden sm:inline">{t("edit")}</span>
                </Link>
              </div>
            )}
          </MotionDiv>

          {/* Bio paragraph */}
          <MotionDiv
            variants={fadeUp}
            className="space-y-5 text-base md:text-lg text-muted-foreground leading-relaxed"
          >
            <p className="whitespace-pre-line">{data.description?.[locale]}</p>
          </MotionDiv>

          {/* Divider */}
          <MotionDiv variants={fadeUp} className="h-px w-full bg-border" />

          {/* Dynamic Sections (Experiences, Associative, Education) */}
          {(data.section_order || experienceSections.map((s) => s.field)).map((sectionType) => {
            const section = experienceSections.find((s) => s.field === sectionType);
            const experiences = section && data[section.field];
            if (!section || !experiences?.length) return null;

            return (
              <Fragment key={section.field}>
                <MotionDiv variants={fadeUp} className="space-y-8">
                  <h2 className="text-sm font-semibold tracking-[0.2em] uppercase text-muted-foreground">
                    {data[section.titleField]?.[locale] || t(section.fallback)}
                  </h2>
                  <div className="space-y-8">
                    {experiences.map((exp) => (
                      <div key={exp.id} className="relative pl-6 border-l border-border/60">
                        <div className="absolute w-3 h-3 bg-primary rounded-full -left-[6.5px] top-1.5 ring-4 ring-background" />
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                          {exp.project_slug ? (
                            <Link 
                              href={`/projects/${exp.project_slug}`}
                              className="text-lg font-bold text-foreground hover:underline flex items-center gap-1.5 group"
                              target="_blank"
                            >
                              {exp.role?.[locale]}
                              <ExternalLink size={18} className="text-muted-foreground ml-1 group-hover:text-foreground transition-colors" />
                            </Link>
                          ) : (
                            <h3 className="text-lg font-bold text-foreground">
                              {exp.role?.[locale]}
                            </h3>
                          )}
                          <span className="text-sm font-medium text-muted-foreground bg-secondary/50 px-3 py-1 rounded-full w-fit">
                            {exp.period?.[locale]}
                          </span>
                        </div>
                        {exp.url ? (
                          <a 
                            href={exp.url.startsWith('http') ? exp.url : `https://${exp.url}`}
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-primary font-medium mb-3 hover:underline inline-block"
                          >
                            {exp.company}
                          </a>
                        ) : (
                          <p className="text-primary font-medium mb-3">
                            {exp.company}
                          </p>
                        )}
                        <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
                          {exp.description?.[locale]}
                        </p>
                      </div>
                    ))}
                  </div>
                </MotionDiv>
                <MotionDiv variants={fadeUp} className="h-px w-full bg-border" />
              </Fragment>
            );
          })}

          {/* Stack */}
          {data.stack_tools && data.stack_tools.length > 0 && (
            <MotionDiv variants={fadeUp} className="space-y-6 w-full">
              <h2 className="text-sm font-semibold tracking-[0.2em] uppercase text-muted-foreground">
                {t("stack")}
              </h2>

              <div className="flex flex-wrap gap-3">
                {data.stack_tools.map((item, idx) => (
                  <a
                    key={`${item.id}-${idx}`}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-secondary/40 hover:bg-secondary text-secondary-foreground border border-border/50 hover:border-primary/50 transition-all hover:scale-105 hover:-translate-y-0.5"
                  >
                    {item.name}
                    <span className="text-[10px] text-muted-foreground/70 font-normal tracking-wider uppercase">
                      {item.category}
                    </span>
                  </a>
                ))}
              </div>
            </MotionDiv>
          )}

        </MotionDiv>
      </main>
    </div>
  );
}

