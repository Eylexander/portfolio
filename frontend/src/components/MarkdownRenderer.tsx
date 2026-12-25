import ReactMarkdown, { type Components } from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSlug from "rehype-slug";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";
import "katex/dist/katex.min.css";
import React from "react";
import type { Root, RootContent } from "hast";
import CopyButton from "./CopyButton";
import ZoomImage from "./ZoomImage";

interface MarkdownRendererProps {
  content: string;
}

const remarkPlugins = [remarkMath];
const rehypePlugins = [rehypeRaw, markLinkedImages, rehypeSlug, rehypeKatex];

// An image inside a link keeps opening that link instead of zooming.
function markLinkedImages() {
  const walk = (node: Root | RootContent, inLink: boolean) => {
    if (node.type === "element" && node.tagName === "img" && inLink) node.properties.dataLinked = true;
    if ("children" in node) {
      const linked = inLink || (node.type === "element" && node.tagName === "a");
      node.children.forEach((child) => walk(child, linked));
    }
  };
  return (tree: Root) => walk(tree, false);
}

const components: Components = {
  pre({ children, ...props }) {
    return (
      <div className="relative group not-prose my-6">
        <pre {...props} className="bg-secondary border border-border rounded-lg p-4 overflow-x-auto text-sm font-mono text-foreground">
          {children}
        </pre>
        <CopyButton text={extractTextFromNode(children)} />
      </div>
    );
  },
  code({ className, children, ...props }: React.HTMLAttributes<HTMLElement> & { inline?: boolean }) {
    // Code block
    if (className) {
      return (
        <code className={className} {...props}>
          {String(children).replace(/\n$/, "")}
        </code>
      );
    }
    // Inline code
    return (
      <code className="bg-secondary border border-border rounded-lg px-3 py-1.5 text-sm font-mono font-medium text-foreground before:content-none after:content-none" {...props}>
        {String(children)}
      </code>
    );
  },
  img({ node, ...props }) {
    // eslint-disable-next-line @next/next/no-img-element
    return node?.properties.dataLinked ? <img {...props} alt={props.alt ?? ""} /> : <ZoomImage {...props} />;
  },
  a({ children, href, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
    return (
      <a
        href={href}
        // Links within the site (/projects/x, #section) stay in the same tab
        {...(/^[/#](?!\/)/.test(href ?? "") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
        className="text-primary hover:underline"
        {...props}
      >
        {children}
      </a>
    );
  },
};

// No "use client": article pages render this on the server, so visitors don't download it.
export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <ReactMarkdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} components={components}>
      {content}
    </ReactMarkdown>
  );
}

function extractTextFromNode(node: React.ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractTextFromNode).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return extractTextFromNode(node.props.children);
  return "";
}
