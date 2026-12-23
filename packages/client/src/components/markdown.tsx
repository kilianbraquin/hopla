import { cn } from "cn";
import type { ComponentProps } from "react";
import ReactMarkdown, { type ExtraProps } from "react-markdown";
import { Link } from "react-router";
import remarkBreaks from "remark-breaks";
import { CopyableCodeBlock } from "@/components/copyable-code";
import { remarkTaskReferences } from "@/lib/remark-task-references";

function MarkdownLink({ node: _node, href, children, ...props }: ComponentProps<"a"> & ExtraProps) {
  const leadsToAPageOfTheClient = href !== undefined && href.startsWith("/");
  if (leadsToAPageOfTheClient) {
    return <Link to={href}>{children}</Link>;
  }
  return (
    <a href={href} target="_blank" rel="noreferrer" {...props}>
      {children}
    </a>
  );
}

function MarkdownCodeBlock({ children }: ComponentProps<"pre">) {
  return <CopyableCodeBlock>{children}</CopyableCodeBlock>;
}

const INLINE_CODE_STYLE =
  "[&_:not(pre)>code]:rounded-md [&_:not(pre)>code]:bg-muted [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:font-normal [&_:not(pre)>code]:before:content-none [&_:not(pre)>code]:after:content-none";
const CODE_BLOCK_STYLE = "prose-pre:rounded-xl prose-pre:border prose-pre:bg-muted/50";
const HEADING_STYLE = "prose-headings:font-semibold";

export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div
      className={cn(
        "prose prose-sm prose-neutral prose-invert max-w-none",
        INLINE_CODE_STYLE,
        CODE_BLOCK_STYLE,
        HEADING_STYLE,
        className,
      )}
    >
      <ReactMarkdown
        remarkPlugins={[remarkBreaks, remarkTaskReferences]}
        components={{
          a: MarkdownLink,
          pre: MarkdownCodeBlock,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
