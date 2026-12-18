import { IconCopy } from "@tabler/icons-react";
import { cn } from "cn";
import { Fragment } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { m } from "@/paraglide/messages.js";

export function CopyableCode({ code, className }: { code: string; className?: string }) {
  function copyCode() {
    navigator.clipboard.writeText(code).then(
      () => toast.success(m.code_copied()),
      () => toast.error(m.code_copy_failed()),
    );
  }

  return (
    <div
      className={cn(
        "flex items-center gap-1 rounded-md bg-input/30 py-1 pr-1 pl-3 ring-1 ring-border ring-inset",
        className,
      )}
    >
      <code className="min-w-0 flex-1 py-0.5 font-mono text-xs wrap-anywhere">
        {/* A word moves to the next line as a whole: a line would otherwise end after the hyphens of an option of a command. */}
        {code.split(" ").map((word, wordIndex) => (
          <Fragment key={wordIndex}>
            {wordIndex > 0 && " "}
            <span className="inline-block max-w-full">{word}</span>
          </Fragment>
        ))}
      </code>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon-xs" aria-label={m.action_copy()} onClick={copyCode}>
            <IconCopy aria-hidden />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{m.action_copy()}</TooltipContent>
      </Tooltip>
    </div>
  );
}

export function ClaudeCodeCommand({ command, className }: { command: string; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-xs text-muted-foreground">{m.label_with_claude_code()}</span>
      <CopyableCode code={command} />
    </div>
  );
}
