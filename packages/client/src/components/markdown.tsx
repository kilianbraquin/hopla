import { cn } from "cn";
import type { ComponentProps, ReactNode } from "react";
import ReactMarkdown, { type ExtraProps } from "react-markdown";
import { Link, useLinkClickHandler, useSearchParams } from "react-router";
import remarkBreaks from "remark-breaks";
import { CopyableCodeBlock } from "@/components/copyable-code";
import { remarkTaskReferences } from "@/lib/remark-task-references";
import { withSelectedTask } from "@/lib/selected-task";
import { parseTaskPath } from "@/lib/task-reference";

// A new tab has no current page to keep: it opens the address of the task, which leads to its project.
function TaskLink({
  href,
  taskId,
  children,
}: {
  href: string;
  taskId: number;
  children: ReactNode;
}) {
  const [searchParams] = useSearchParams();
  const selectTask = useLinkClickHandler({
    search: withSelectedTask(searchParams, taskId).toString(),
  });
  return (
    <a href={href} onClick={selectTask}>
      {children}
    </a>
  );
}

function MarkdownLink({ node: _node, href, children, ...props }: ComponentProps<"a"> & ExtraProps) {
  const leadsToAPageOfTheClient = href !== undefined && href.startsWith("/");
  if (leadsToAPageOfTheClient) {
    const linkedTaskId = parseTaskPath(href);
    return linkedTaskId === null ? (
      <Link to={href}>{children}</Link>
    ) : (
      <TaskLink href={href} taskId={linkedTaskId}>
        {children}
      </TaskLink>
    );
  }
  return (
    <a href={href} target="_blank" rel="noreferrer" {...props}>
      {children}
    </a>
  );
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
          pre: CopyableCodeBlock,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
