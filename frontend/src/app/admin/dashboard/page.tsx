"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import Loader from "@/components/Loader";
import apiClient from "@/lib/api-client";
import { Article, ContactMessage } from "@/types";
import ProjectsTab from "./ProjectsTab";
import UploadsTab from "./UploadsTab";
import MessagesTab from "./MessagesTab";
import SettingsTab from "./SettingsTab";

const TABS = [
  { id: "projects", label: "Projects" },
  { id: "uploads", label: "Uploads" },
  { id: "messages", label: "Messages" },
  { id: "settings", label: "Settings" },
] as const;

export default function AdminDashboard() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [uploads, setUploads] = useState<string[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [ollamaModel, setOllamaModel] = useState("");
  const [loading, setLoading] = useState(true);
  // In the URL so a refresh keeps the tab
  const tabParam = useSearchParams().get("tab");
  const activeTab = TABS.find(({ id }) => id === tabParam)?.id ?? "projects";

  const fetchData = async () => {
    try {
      const [articlesData, uploadsData, messagesData, settingsData] = await Promise.all([
        apiClient.getArticles(true),
        apiClient.getUploads(),
        apiClient.getContactMessages(),
        apiClient.getSettings().catch(() => null),
      ]);
      setArticles(articlesData || []);
      setUploads(uploadsData || []);
      setMessages(messagesData || []);
      if (settingsData) {
        setOllamaModel(settingsData.ollama_model || "");
      }
    } catch {
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- setState only runs after await
    fetchData();
  }, []);

  return (
    <div className="min-h-full bg-background pb-12">
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 sm:mb-8">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] uppercase text-primary mb-1">Dashboard</p>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">Overview</h1>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-border mb-6 overflow-x-auto whitespace-nowrap pb-1 scrollbar-hide [&::-webkit-scrollbar]:hidden justify-center sm:justify-start">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => window.history.replaceState(null, "", `?tab=${id}`)}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${activeTab === id
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="border border-border rounded-xl overflow-hidden bg-card">
          {loading ? (
            <Loader size="md" className="py-16" />
          ) : activeTab === "projects" ? (
            <ProjectsTab articles={articles} onChange={fetchData} />
          ) : activeTab === "uploads" ? (
            <UploadsTab uploads={uploads} onChange={fetchData} />
          ) : activeTab === "messages" ? (
            <MessagesTab messages={messages} onChange={fetchData} />
          ) : (
            <SettingsTab initialOllamaModel={ollamaModel} onChange={fetchData} />
          )}
        </div>
      </main>
    </div>
  );
}
