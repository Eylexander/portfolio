"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import apiClient from "@/lib/api-client";
import { useAuthStore } from "@/store/authStore";
import { useOllama } from "@/hooks/useOllama";

const inputClass = "w-full px-3 py-2 bg-background border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50";

export default function SettingsTab({ initialOllamaModel, onChange }: { initialOllamaModel: string; onChange: () => void }) {
  const { logout } = useAuthStore();
  const router = useRouter();
  const { isConfigured: isOllamaConfigured, models: availableModels } = useOllama();

  const [ollamaModel, setOllamaModel] = useState(initialOllamaModel);
  const [updatingSettings, setUpdatingSettings] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [updatingCredentials, setUpdatingCredentials] = useState(false);

  const handleUpdateSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdatingSettings(true);
    try {
      await apiClient.updateSettings({ ollama_model: ollamaModel });
      toast.success("Settings updated successfully.");
      onChange();
    } catch {
      toast.error("Failed to update settings");
    } finally {
      setUpdatingSettings(false);
    }
  };

  const handleUpdateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername && !newPassword) {
      toast.error("Please enter a new username or password");
      return;
    }
    setUpdatingCredentials(true);
    try {
      await apiClient.updateCredentials(newUsername || undefined, newPassword || undefined);
      toast.success("Credentials updated successfully. Please log in again.");
      logout();
      router.push("/login");
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } };
      toast.error(error.response?.data?.error || "Failed to update credentials");
    } finally {
      setUpdatingCredentials(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-12">
      {isOllamaConfigured && (
        <div>
          <h2 className="text-lg font-semibold mb-1">Ollama Configuration</h2>
          <p className="text-xs text-muted-foreground mb-4">Ollama is connected. Select the model to use for auto-translations.</p>
          <form onSubmit={handleUpdateSettings} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-muted-foreground mb-1">Ollama Model</label>
              {availableModels.length > 0 ? (
                <select
                  value={ollamaModel}
                  onChange={(e) => setOllamaModel(e.target.value)}
                  className={inputClass}
                >
                  <option value="">Use .env default</option>
                  {availableModels.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={ollamaModel}
                  onChange={(e) => setOllamaModel(e.target.value)}
                  placeholder="e.g. llama3 (leave blank to use .env default)"
                  className={inputClass}
                />
              )}
              <p className="text-xs text-muted-foreground mt-1">This overrides the OLLAMA_MODEL environment variable for auto-translations.</p>
            </div>
            <button
              type="submit"
              disabled={updatingSettings}
              className="py-2 px-4 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {updatingSettings ? "Saving..." : "Save Settings"}
            </button>
          </form>
        </div>
      )}

      <div>
        <h2 className="text-lg font-semibold mb-4">Update Credentials</h2>
        <form onSubmit={handleUpdateCredentials} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">New Username</label>
            <input
              type="text"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder="Leave blank to keep current"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Leave blank to keep current"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-muted-foreground mb-1">Confirm New Password</label>
            <input
              type="password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              placeholder="Confirm new password"
              className={inputClass}
            />
          </div>
          <button
            type="submit"
            disabled={updatingCredentials || (!newUsername && !newPassword) || newPassword !== confirmNewPassword}
            className="w-full py-2 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {updatingCredentials ? "Updating..." : "Update Credentials"}
          </button>
        </form>
      </div>
    </div>
  );
}
