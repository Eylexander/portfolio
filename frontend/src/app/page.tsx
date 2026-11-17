"use client";

import { useEffect } from "react";
import { motion, useMotionValue } from "framer-motion";
import TypewriterText from "@/components/TypewriterText";
import Link from "next/link";
import { useTranslations } from "next-intl";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import { Sun, Moon, Github, Mail } from "lucide-react";
import { useTheme } from "next-themes";

// Print registration marks framing the page
const cornerMarks = [
  "top-0 left-0 border-t border-l",
  "top-0 right-0 border-t border-r",
  "bottom-0 left-0 border-b border-l",
  "bottom-0 right-0 border-b border-r",
];

export default function Home() {
  const t = useTranslations("HomePage");
  const navT = useTranslations("Navigation");
  const { resolvedTheme, setTheme } = useTheme();

  // Live pointer readout for the corner HUD; motion values write to the DOM without re-rendering
  const hudX = useMotionValue("0000");
  const hudY = useMotionValue("0000");
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      hudX.set(String(Math.round(e.clientX)).padStart(4, "0"));
      hudY.set(String(Math.round(e.clientY)).padStart(4, "0"));
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [hudX, hudY]);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.12,
        delayChildren: 0.3,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 24, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { duration: 0.7, ease: "easeOut" as const },
    },
  };

  const titleText = "eylexander";
  const titleVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.06,
        delayChildren: 0.5,
      },
    },
  };

  const letterVariants = {
    hidden: { opacity: 0, y: 60, rotateX: -90 },
    visible: {
      opacity: 1,
      y: 0,
      rotateX: 0,
      transition: { type: "spring" as const, damping: 14, stiffness: 120 },
    },
  };

  const roles = t("roles").split(",").map((r) => r.trim());

  const navLinks = [
    { href: "/about", label: navT("about") },
    { href: "/projects", label: navT("projects") },
    { href: "/contact", label: navT("contact") },
  ];

  const socialLinks = [
    {
      href: "https://github.com/eylexander",
      icon: <Github size={14} />,
      label: "GitHub"
    },
    {
      href: "mailto:me@eylexander.fr",
      icon: <Mail size={14} />,
      label: "Email"
    },
  ];

  return (
    <main className="relative w-full h-screen overflow-hidden selection:bg-primary/30">

      {/* Registration marks + pointer HUD */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0, scale: 1.02 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 1.1, duration: 0.8, ease: "easeOut" }}
        className="pointer-events-none absolute inset-3 sm:inset-5"
      >
        {cornerMarks.map((pos) => (
          <span key={pos} className={`absolute w-4 h-4 sm:w-6 sm:h-6 border-foreground/30 ${pos}`} />
        ))}
        <div className="absolute bottom-3 left-5 sm:bottom-4 sm:left-8 flex gap-4 font-mono text-[10px] tracking-[0.2em] text-muted-foreground/70 pointer-coarse:hidden">
          <span>x <motion.span>{hudX}</motion.span></span>
          <span>y <motion.span>{hudY}</motion.span></span>
        </div>
      </motion.div>

      {/* Top-right controls */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8, duration: 0.6, ease: "easeOut" }}
        className="absolute top-6 right-6 sm:top-9 sm:right-10 z-50 flex items-center gap-2"
      >
        <LocaleSwitcher />
        <button
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          aria-label="Toggle theme"
          className="p-2 rounded-full text-muted-foreground hover:text-foreground bg-background/50 backdrop-blur-sm border border-border/40 hover:bg-secondary transition-all duration-200"
        >
          <motion.span
            key={resolvedTheme}
            initial={{ rotate: -30, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="block"
          >
            {/* CSS picks the icon so server and client markup match */}
            <Sun size={14} className="hidden dark:block" />
            <Moon size={14} className="dark:hidden" />
          </motion.span>
        </button>
      </motion.div>

      {/* Main Content */}
      <motion.div
        className="z-10 absolute inset-0 flex flex-col items-center px-4"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Top half — Nav pinned to bottom */}
        <motion.div
          variants={itemVariants}
          className="flex-1 flex items-end pb-6 md:pb-10"
        >
          <nav className="flex flex-wrap justify-center gap-6 md:gap-12 font-mono">
            {navLinks.map((link, i) => (
              <Link key={link.href} href={link.href} className="group relative py-1">
                <span className="mr-2 align-top text-[10px] text-primary/70 group-hover:text-primary transition-colors duration-300">
                  0{i + 1}
                </span>
                <span className="text-xs md:text-sm tracking-[0.12em] text-muted-foreground group-hover:text-foreground transition-colors duration-300">
                  {link.label}
                </span>
                <span className="absolute bottom-0 left-0 h-px w-0 bg-primary group-hover:w-full transition-all duration-300 ease-out" />
              </Link>
            ))}
          </nav>
        </motion.div>

        {/* Title — exact vertical center */}
        <motion.h1
          aria-label={titleText}
          className="riso font-display text-[clamp(3rem,13vw,10rem)] font-extrabold tracking-[-0.04em] leading-none text-foreground flex [perspective:800px]"
          variants={titleVariants}
        >
          {titleText.split("").map((char, index) => (
            <motion.span
              key={index}
              aria-hidden="true"
              variants={letterVariants}
              whileHover={{ y: -14, transition: { type: "spring", stiffness: 500, damping: 12 } }}
              className="inline-block cursor-default hover:text-primary transition-colors duration-300"
            >
              {char}
            </motion.span>
          ))}
        </motion.h1>

        {/* Bottom half — Typewriter + Social pinned to top */}
        <motion.div
          variants={itemVariants}
          className="flex-1 flex flex-col items-center pt-6 md:pt-10 gap-6 md:gap-8"
        >
          <p className="font-mono text-xs md:text-sm text-muted-foreground tracking-[0.12em] min-h-[1.5em]">
            <span className="text-primary mr-2" aria-hidden="true">&gt;</span>
            <TypewriterText words={roles} speed={70} pause={2400} />
          </p>
          <div className="flex items-center gap-2">
            {socialLinks.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                className="p-2 rounded-full text-muted-foreground hover:text-foreground bg-background/50 backdrop-blur-sm border border-border/40 hover:bg-secondary hover:border-primary/40 transition-all duration-200"
              >
                {s.icon}
              </a>
            ))}
          </div>
        </motion.div>
      </motion.div>
    </main>
  );
}
