import { cn } from "cn";
import type { ComponentProps, ReactNode } from "react";
import ReactMarkdown, { type ExtraProps } from "react-markdown";
import { Link, useLinkClickHandler } from "react-router";
import remarkBreaks from "remark-breaks";
import { CopyableCodeBlock } from "@/components/copyable-code";
import { remarkTaskReferences } from "@/lib/remark-task-references";
import { useSelectedTaskPathOnCurrentPage } from "@/lib/selected-task";
import { parseTaskPath, taskPath } from "@/lib/task-reference";

// A click selects the task over the current page, while a new tab opens the address of the task.
function TaskLink({ taskId, children }: { taskId: number; children: ReactNode }) {
  const selectedTaskPathOnCurrentPage = useSelectedTaskPathOnCurrentPage();
  const selectTask = useLinkClickHandler(selectedTaskPathOnCurrentPage(taskId));
  return (
    <a href={taskPath(taskId)} onClick={selectTask}>
      {children}
    </a>
  );
}

function MarkdownLink({ node: _node, href, children, ...props }: ComponentProps<"a"> & ExtraProps) {
  const linkedTaskId = href === undefined ? null : parseTaskPath(href);
  if (linkedTaskId !== null) {
    return <TaskLink taskId={linkedTaskId}>{children}</TaskLink>;
  }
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
