"use client";

import { usePathname } from "next/navigation";
import HalftoneBackground from "./HalftoneBackground";

export default function BackgroundWrapper() {
  const pathname = usePathname() || "";

  const isHome = pathname === "/";
  const isProjectSlug = pathname.match(/\/projects\/.+/);
  const isHidden = pathname.startsWith("/admin") || pathname.startsWith("/login");

  if (isHidden) return null;

  let backgroundClass = "";
  if (isProjectSlug) {
    backgroundClass = "!opacity-0 blur-md";
  } else if (!isHome) {
    backgroundClass = "blur-[6px] !opacity-50 dark:!opacity-30 [mask-image:radial-gradient(ellipse_60%_80%_at_50%_30%,transparent_0%,black_100%)]";
  }

  return (
    <HalftoneBackground
      className={`transition-all duration-700 ease-in-out ${backgroundClass}`}
    />
  );
}