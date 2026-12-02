"use client";

import { Trash2, Copy } from "lucide-react";
import toast from "react-hot-toast";
import apiClient from "@/lib/api-client";
import { ContactMessage } from "@/types";

export default function MessagesTab({ messages, onChange }: { messages: ContactMessage[]; onChange: () => void }) {
  const handleDelete = async (id: string) => {
    if (!confirm("Delete this message?")) return;
    try {
      await apiClient.deleteContactMessage(id);
      toast.success("Message deleted");
      onChange();
    } catch {
      toast.error("Failed to delete message");
    }
  };

  const handleCopyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      toast.success("Email copied to clipboard");
    } catch (err) {
      toast.error("Failed to copy email");
      console.error(err);
    }
  };

  if (messages.length === 0) {
    return (
      <div className="p-4 sm:p-6">
        <div className="py-16 text-center text-sm text-muted-foreground flex flex-col items-center gap-3">
          <p>No messages yet.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6">
      <div className="space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className="p-4 border border-border rounded-lg bg-secondary/10">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start mb-2 gap-2 sm:gap-0">
              <div>
                <h3 className="font-semibold text-foreground">{msg.subject}</h3>
                <p className="text-xs text-muted-foreground">
                  From: {msg.name} (
                  <button
                    onClick={() => handleCopyEmail(msg.email)}
                    className="hover:text-primary hover:underline transition-colors inline-flex items-center gap-1"
                    title="Copy email"
                  >
                    {msg.email}
                    <Copy size={10} />
                  </button>
                  )
                </p>
              </div>
              <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-3">
                <span className="text-xs text-muted-foreground">
                  {new Date(msg.created_at).toLocaleString()}
                </span>
                <button
                  onClick={() => handleDelete(msg.id)}
                  className="p-1.5 hover:bg-destructive/10 text-muted-foreground hover:text-destructive rounded-md transition-colors"
                  title="Delete"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
            <p className="text-sm text-foreground whitespace-pre-wrap mt-3">{msg.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
