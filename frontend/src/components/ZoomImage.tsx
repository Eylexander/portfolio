"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";

/** An image that opens full screen on click, Enter or Space. */
export default function ZoomImage({ alt, className = "", ...props }: React.ComponentProps<"img">) {
  const t = useTranslations("Projects");
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Not wrapped in a <button>, which would break widths like width="50%" set in articles */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        {...props}
        alt={alt ?? ""}
        className={`cursor-zoom-in ${className}`}
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        aria-label={alt ? `${t("enlarge")}: ${alt}` : t("enlarge")}
        onClick={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          setOpen(true);
        }}
      />
      {open && createPortal(
        <dialog
          ref={(el) => { if (el && !el.open) el.showModal(); }}
          aria-label={alt || t("enlarge")}
          onClose={() => setOpen(false)}
          onClick={(e) => e.currentTarget.close()}
          className="fixed inset-0 m-0 w-dvw h-dvh max-w-none max-h-none p-4 sm:p-8 bg-transparent backdrop:bg-black/90 cursor-zoom-out transition-opacity duration-200 starting:opacity-0"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={props.src} alt={alt ?? ""} className="w-full h-full object-contain" />
          <button
            type="button"
            aria-label={t("close")}
            className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white hover:bg-black"
          >
            <X size={20} />
          </button>
        </dialog>,
        document.body
      )}
    </>
  );
}
