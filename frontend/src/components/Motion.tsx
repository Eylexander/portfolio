"use client";

import { motion } from "framer-motion";

// For server components. "framer-motion/client" would do, but it adds every HTML element to all pages.
export const MotionDiv = motion.div;
export const MotionArticle = motion.article;
