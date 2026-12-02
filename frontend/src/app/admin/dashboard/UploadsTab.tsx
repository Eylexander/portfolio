"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Trash2, Eye, Image as ImageIcon, Copy, Check, Code, Upload, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import apiClient from "@/lib/api-client";
import { listFadeUp, listStagger } from "@/lib/animations";

export default function UploadsTab({ uploads, onChange }: { uploads: string[]; onChange: () => void }) {
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({});
  const [isUploading, setIsUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setIsUploading(true);
    try {
      await Promise.all(files.map((file) => apiClient.uploadImage(file)));
      toast.success(files.length > 1 ? "Images uploaded!" : "Image uploaded!");
      onChange();
    } catch {
      toast.error("Failed to upload image");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleDelete = async (filename: string) => {
    if (!confirm("Delete this upload?")) return;
    try {
      await apiClient.deleteUpload(filename);
      toast.success("Upload deleted");
      onChange();
    } catch {
      toast.error("Failed to delete upload");
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(text);
      toast.success("URL copied to clipboard");
      setTimeout(() => setCopiedText(null), 2000);
    } catch (err) {
      toast.error("Failed to copy URL");
      console.error(err);
    }
  };

  return (
    <div className="p-4 sm:p-6">
      <div className="flex justify-end mb-4">
        <label
          className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground bg-background border border-border rounded-lg hover:bg-secondary transition-colors shadow-sm cursor-pointer ${isUploading ? "opacity-60 pointer-events-none" : ""}`}
          title="Upload image"
        >
          {isUploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          <span>Upload</span>
          <input
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={handleUpload}
            disabled={isUploading}
          />
        </label>
      </div>
      {uploads.length === 0 ? (
        <div className="py-16 text-center text-sm text-muted-foreground flex flex-col items-center gap-3">
          <ImageIcon size={32} className="opacity-20" />
          <p>No images uploaded yet.</p>
        </div>
      ) : (
        <motion.div
          variants={listStagger}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4"
        >
          {uploads.map((url, index) => {
            const imgTag = `<img src="${url}" alt="Image" width="100%" />`;
            return (
              <motion.div
                key={url}
                variants={listFadeUp}
                className="group relative aspect-square rounded-lg overflow-hidden border border-border bg-secondary/20 cursor-pointer"
              >
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full h-full relative"
                >
                  {!loadedImages[url] && (
                    <div className="absolute inset-0 bg-muted animate-pulse" />
                  )}
                  <Image
                    src={url}
                    alt={`Upload ${index}`}
                    width={400}
                    height={400}
                    unoptimized
                    onLoad={() => setLoadedImages((prev) => ({ ...prev, [url]: true }))}
                    className={`w-full h-full object-cover transition-all duration-300 group-hover:scale-105 ${
                      loadedImages[url] ? "opacity-100" : "opacity-0"
                    }`}
                  />
                </a>
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => window.open(url, '_blank')}
                      className="p-2 bg-background/90 text-foreground rounded-md hover:bg-background transition-colors"
                      title="Open Image"
                    >
                      <Eye size={16} />
                    </button>
                    <button
                      onClick={() => handleCopy(url)}
                      className="p-2 bg-background/90 text-foreground rounded-md hover:bg-background transition-colors"
                      title="Copy URL"
                    >
                      {copiedText === url ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                    </button>
                    <button
                      onClick={() => handleCopy(imgTag)}
                      className="p-2 bg-background/90 text-foreground rounded-md hover:bg-background transition-colors"
                      title="Copy Markdown"
                    >
                      {copiedText === imgTag ? <Check size={16} className="text-green-500" /> : <Code size={16} />}
                    </button>
                    <button
                      onClick={() => handleDelete(url.split('/').pop()!)}
                      className="p-2 bg-background/90 text-red-500 rounded-md hover:bg-background transition-colors"
                      title="Delete Image"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </div>
  );
}
