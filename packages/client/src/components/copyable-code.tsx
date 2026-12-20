import { IconCopy } from "@tabler/icons-react";
import { cn } from "cn";
import { Fragment } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { m } from "@/paraglide/messages.js";

function copyCode(code: string) {
  navigator.clipboard.writeText(code).then(
    () => toast.success(m.code_copied()),
    () => toast.error(m.code_copy_failed()),
  );
}

export function InlineCopyableCode({ code }: { code: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="xs"
          className="h-5 rounded-sm px-1.5 align-middle font-mono font-normal text-foreground"
          onClick={() => copyCode(code)}
        >
          {code}
          <IconCopy className="text-muted-foreground" aria-hidden />
          <span className="sr-only">{m.action_copy()}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>{m.action_copy()}</TooltipContent>
    </Tooltip>
  );
}

type CommandProps = { command: string; className?: string };

function LabeledCommand({ label, command, className }: CommandProps & { label: string }) {
  return (
    <div
      className={cn(
        "rounded-md bg-input/30 pt-1 pb-2 pl-3 ring-1 ring-border ring-inset",
        className,
      )}
    >
      <div className="flex items-center gap-1 pr-1">
        <span className="min-w-0 flex-1 text-xs text-muted-foreground">{label}</span>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={m.action_copy()}
              onClick={() => copyCode(command)}
            >
              <IconCopy aria-hidden />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{m.action_copy()}</TooltipContent>
        </Tooltip>
      </div>
      <code className="block pr-3 font-mono text-xs wrap-anywhere">
        {/* A word moves to the next line as a whole: a line would otherwise end after the hyphens of an option of a command. */}
        {command.split(" ").map((word, wordIndex) => (
          <Fragment key={wordIndex}>
            {wordIndex > 0 && " "}
            <span className="inline-block max-w-full">{word}</span>
          </Fragment>
        ))}
      </code>
    </div>
  );
}

export function ClaudeCodeCommand({ command, className }: CommandProps) {
  return (
    <LabeledCommand label={m.label_with_claude_code()} command={command} className={className} />
  );
}

export function TerminalCommand({ command, className }: CommandProps) {
  return <LabeledCommand label={m.label_in_a_terminal()} command={command} className={className} />;
}
