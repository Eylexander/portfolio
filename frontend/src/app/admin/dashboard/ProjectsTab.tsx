"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Edit, Trash2, Plus, Eye, EyeOff, Star, Download, Upload, Search } from "lucide-react";
import toast from "react-hot-toast";
import { useTranslations } from "next-intl";
import apiClient from "@/lib/api-client";
import { listFadeUp, listStagger } from "@/lib/animations";
import { Article } from "@/types";

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function getSnippet(content: string, query: string) {
  if (!content || !query) return null;
  const index = content.toLowerCase().indexOf(query.toLowerCase());
  if (index === -1) return null;

  const start = Math.max(0, index - 40);
  const end = Math.min(content.length, index + query.length + 40);
  let snippet = content.substring(start, end);
  if (start > 0) snippet = "..." + snippet;
  if (end < content.length) snippet = snippet + "...";

  // split() with a capture group puts the matches at odd indices
  return snippet.split(new RegExp(`(${escapeRegExp(query)})`, "gi")).map((part, i) =>
    i % 2 === 1 ? <mark key={i} className="bg-yellow-200 dark:bg-yellow-800 text-black dark:text-white px-1 rounded">{part}</mark> : part
  );
}

function ProjectDate({ article }: { article: Article }) {
  return (
    <>
      {new Date(article.project_date || article.created_at).toLocaleDateString()}
      {article.project_end_date && (
        <> &ndash; {new Date(article.project_end_date).toLocaleDateString()}</>
      )}
    </>
  );
}

export default function ProjectsTab({ articles, onChange }: { articles: Article[]; onChange: () => void }) {
  const t = useTranslations("Admin");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingTagsId, setEditingTagsId] = useState<string | null>(null);
  const [editingTagsValue, setEditingTagsValue] = useState("");

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this article?")) return;
    try {
      await apiClient.deleteArticle(id);
      toast.success("Article deleted");
      onChange();
    } catch {
      toast.error("Failed to delete article");
    }
  };

  const handleUpdateTags = async (article: Article, newTagsStr: string) => {
    setEditingTagsId(null);
    try {
      const tagsArray = newTagsStr.split(",").map(t => t.trim()).filter(Boolean);
      await apiClient.updateArticle(article.id, { ...article, tags: tagsArray });
      toast.success("Tags updated");
      onChange();
    } catch {
      toast.error("Failed to update tags");
    }
  };

  const handleToggleFeatured = async (article: Article) => {
    try {
      const isFeatured = article.tags.includes("featured");
      const newTags = isFeatured
        ? article.tags.filter(t => t !== "featured")
        : [...article.tags, "featured"];

      await apiClient.updateArticle(article.id, { ...article, tags: newTags });
      toast.success(isFeatured ? "Removed from featured" : "Added to featured");
      onChange();
    } catch {
      toast.error("Failed to update featured status");
    }
  };

  const handleExportBackup = async () => {
    try {
      const blob = await apiClient.exportBackup();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `portfolio_backup_${new Date().toISOString().split('T')[0]}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success("Backup exported successfully");
    } catch {
      toast.error("Failed to export backup");
    }
  };

  const handleImportBackup = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!confirm(`Are you sure you want to restore this backup? This will overwrite current database collections (Articles, About, and Messages) and your uploads database folder!`)) {
      event.target.value = '';
      return;
    }

    const restorePromise = apiClient.importBackup(file).then(() => {
      onChange();
      event.target.value = '';
    });

    toast.promise(restorePromise, {
      loading: 'Restoring backup...',
      success: 'Backup restored successfully.',
      error: 'Failed to import backup'
    });
  };

  const query = searchQuery.toLowerCase();
  const filteredArticles = !query ? articles : articles.filter((article) =>
    [article.title?.["en-US"], article.title?.["fr-FR"], article.content?.["en-US"], article.content?.["fr-FR"]]
      .some((field) => field?.toLowerCase().includes(query))
  );

  return (
    <div className="flex flex-col">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 gap-4 border-b border-border bg-secondary/10">
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportBackup}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground bg-background border border-border rounded-lg hover:bg-secondary transition-colors shadow-sm"
            title="Export Backup"
          >
            <Download size={14} /> <span className="hidden sm:inline">Export</span>
          </button>
          <label
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground bg-background border border-border rounded-lg hover:bg-secondary transition-colors shadow-sm cursor-pointer"
            title="Import Backup"
          >
            <Upload size={14} /> <span className="hidden sm:inline">Import</span>
            <input
              type="file"
              accept=".zip"
              className="hidden"
              onChange={handleImportBackup}
            />
          </label>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search size={14} className="text-muted-foreground" />
            </div>
            <input
              type="text"
              className="block w-full pl-9 pr-3 py-1.5 border border-border rounded-lg leading-5 bg-background text-foreground placeholder-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary sm:text-sm transition-colors"
              placeholder="Search across articles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Link
            href="/admin/articles/new"
            className="flex shrink-0 items-center justify-center gap-2 bg-primary text-primary-foreground px-3 sm:px-4 py-2 rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors shadow-sm"
          >
            <Plus size={15} /> <span className="hidden sm:inline">{t("new_project")}</span>
          </Link>
        </div>
      </div>
      <div className="overflow-x-auto">
        <motion.table
          variants={listStagger}
          initial="hidden"
          animate="visible"
          className="w-full text-sm min-w-full"
        >
          <thead>
            <tr className="border-b border-border bg-secondary/40">
              <th className="py-3 px-4 sm:px-5 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">Title</th>
              <th className="hidden sm:table-cell py-3 px-4 sm:px-5 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">Status</th>
              <th className="hidden md:table-cell py-3 px-4 sm:px-5 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">Date</th>
              <th className="py-3 px-4 sm:px-5 text-right text-xs font-semibold tracking-wide text-muted-foreground uppercase">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredArticles.map((article) => {
              const snippet = searchQuery
                ? getSnippet(article.content?.["en-US"] || "", searchQuery) || getSnippet(article.content?.["fr-FR"] || "", searchQuery)
                : null;

              return (
                <motion.tr
                  key={article.id}
                  variants={listFadeUp}
                  className="border-b border-border/60 hover:bg-secondary/20 transition-colors"
                >
                  <td className="py-3.5 px-4 sm:px-5 font-medium text-foreground">
                    <Link href={`/projects/${article.slug}`} className="hover:text-primary hover:underline transition-colors line-clamp-1 block">
                      {article.title?.["en-US"] || article.title?.["fr-FR"] || "Untitled"}
                    </Link>
                    {snippet && (
                      <div className="mt-1 text-xs text-muted-foreground font-normal italic overflow-hidden text-ellipsis line-clamp-2">
                        &quot;...{snippet}...&quot;
                      </div>
                    )}
                    <div className="flex sm:hidden items-center gap-2 mt-1 text-xs text-muted-foreground">
                      {article.is_visible ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                          <Eye size={10} /> Visible
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <EyeOff size={10} /> Hidden
                        </span>
                      )}
                      <span>•</span>
                      <span><ProjectDate article={article} /></span>
                    </div>
                    {/* Tags quick edit */}
                    <div className="mt-2 hidden sm:block relative">
                      {editingTagsId === article.id ? (
                        <div className="absolute top-0 left-0 z-10 p-2 bg-card border border-border rounded-md shadow-lg shadow-black/5 flex flex-col gap-2 min-w-[250px]">
                          <div className="flex items-center justify-between pointer-events-none">
                            <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Edit Tags</span>
                            <span className="text-[10px] text-muted-foreground">Comma separated</span>
                          </div>
                          <textarea
                            autoFocus
                            className="text-xs bg-background border border-border rounded-md px-2 py-1.5 w-full min-h-[60px] focus:outline-none focus:ring-1 focus:ring-primary/50 resize-none font-mono"
                            value={editingTagsValue}
                            onChange={(e) => setEditingTagsValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleUpdateTags(article, editingTagsValue);
                              } else if (e.key === 'Escape') {
                                setEditingTagsId(null);
                              }
                            }}
                          />
                          <div className="flex justify-start gap-1 flex-wrap">
                            {editingTagsValue.split(",").map(t => t.trim()).filter(Boolean).map(tag => (
                              <span key={tag} className="px-1.5 py-0.5 text-[10px] rounded-sm bg-secondary opacity-70">
                                {tag}
                              </span>
                            ))}
                          </div>
                          <div className="flex justify-end gap-2 mt-1">
                            <button
                              className="text-[10px] text-muted-foreground hover:text-foreground px-2 py-1"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingTagsId(null);
                              }}
                            >
                              Cancel
                            </button>
                            <button
                              className="text-[10px] bg-primary text-primary-foreground px-2 py-1 rounded-sm hover:opacity-90"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUpdateTags(article, editingTagsValue);
                              }}
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          className="flex flex-wrap gap-1 cursor-pointer hover:opacity-80"
                          onClick={() => {
                            setEditingTagsId(article.id);
                            setEditingTagsValue(article.tags.join(", "));
                          }}
                          title="Click to edit tags"
                        >
                          {article.tags.length > 0 ? article.tags.map((tag) => (
                            <span key={tag} className="px-1.5 py-0.5 text-[10px] font-medium rounded-sm bg-secondary text-secondary-foreground">
                              {tag}
                            </span>
                          )) : (
                            <span className="text-[10px] text-muted-foreground border border-dashed border-border px-1.5 py-0.5 rounded-sm hover:bg-secondary cursor-pointer transition-colors">+ Add tags</span>
                          )}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="hidden sm:table-cell py-3.5 px-4 sm:px-5">
                    {article.is_visible ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        <Eye size={12} /> Visible
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <EyeOff size={12} /> Hidden
                      </span>
                    )}
                  </td>
                  <td className="hidden md:table-cell py-3.5 px-4 sm:px-5 text-muted-foreground text-xs">
                    <ProjectDate article={article} />
                  </td>
                  <td className="py-3.5 px-4 sm:px-5">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => handleToggleFeatured(article)}
                        className={`p-1.5 rounded-md transition-colors ${article.tags.includes("featured")
                          ? "text-yellow-500 hover:bg-yellow-500/10"
                          : "text-muted-foreground hover:text-yellow-500 hover:bg-yellow-500/10"
                          }`}
                        title={article.tags.includes("featured") ? "Remove from featured" : "Add to featured"}
                      >
                        <Star size={15} fill={article.tags.includes("featured") ? "currentColor" : "none"} />
                      </button>
                      <Link
                        href={`/admin/articles/${article.id}`}
                        className="p-1.5 hover:bg-accent rounded-md text-muted-foreground hover:text-foreground transition-colors"
                        title="Edit"
                      >
                        <Edit size={15} />
                      </Link>
                      <button
                        onClick={() => handleDelete(article.id)}
                        className="p-1.5 hover:bg-destructive/10 text-muted-foreground hover:text-destructive rounded-md transition-colors"
                        title="Delete"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              );
            })}
            {articles.length === 0 && (
              <tr>
                <td colSpan={4} className="py-16 text-center text-sm text-muted-foreground">
                  No projects yet.{" "}
                  <Link href="/admin/articles/new" className="text-primary hover:underline">
                    Create your first one.
                  </Link>
                </td>
              </tr>
            )}
            {articles.length > 0 && filteredArticles.length === 0 && (
              <tr>
                <td colSpan={4} className="py-16 text-center text-sm text-muted-foreground">
                  No matches found across articles for &quot;{searchQuery}&quot;.
                </td>
              </tr>
            )}
          </tbody>
        </motion.table>
      </div>
    </div>
  );
}
