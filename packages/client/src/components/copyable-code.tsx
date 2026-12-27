import { IconCopy } from "@tabler/icons-react";
import { cn } from "cn";
import { Fragment, type ReactNode, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { m } from "@/paraglide/messages.js";

function copyText(text: string) {
  navigator.clipboard.writeText(text).then(
    () => toast.success(m.text_copied()),
    () => toast.error(m.text_copy_failed()),
  );
}

function CopyCodeButton({ onCopy, className }: { onCopy: () => void; className?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-xs"
          className={className}
          aria-label={m.action_copy()}
          onClick={onCopy}
        >
          <IconCopy aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{m.action_copy()}</TooltipContent>
    </Tooltip>
  );
}

export function CopyableCodeBlock({ children }: { children?: ReactNode }) {
  const codeRef = useRef<HTMLPreElement>(null);

  function copyBlock() {
    if (codeRef.current !== null) {
      copyText(codeRef.current.textContent.trimEnd());
    }
  }

  return (
    <div className="relative my-5 first:mt-0 last:mb-0">
      <pre ref={codeRef} className="my-0! pr-10 whitespace-pre-wrap">
        {children}
      </pre>
      <CopyCodeButton
        className="absolute top-1.5 right-1.5 text-muted-foreground"
        onCopy={copyBlock}
      />
    </div>
  );
}

// A word moves to the next line as a whole: a line would otherwise end after the hyphens of an option of a command.
function WholeWords({ text }: { text: string }) {
  return text.split(" ").map((word, wordIndex) => (
    <Fragment key={wordIndex}>
      {wordIndex > 0 && " "}
      <span className="inline-block max-w-full">{word}</span>
    </Fragment>
  ));
}

export function CodingAgentMessage({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3 px-4 py-3.5">
      <code className="min-w-0 flex-1 font-mono text-xs leading-6 wrap-anywhere">
        <WholeWords text={message} />
      </code>
      <CopyCodeButton className="text-muted-foreground" onCopy={() => copyText(message)} />
    </div>
  );
}

export function TerminalCommand({ command, className }: { command: string; className?: string }) {
  return (
    <div
      className={cn(
        "rounded-md bg-input/30 pt-1 pb-2 pl-3 ring-1 ring-border ring-inset",
        className,
      )}
    >
      <div className="flex items-center gap-1 pr-1">
        <span className="min-w-0 flex-1 text-xs text-muted-foreground">
          {m.label_in_a_terminal()}
        </span>
        <CopyCodeButton onCopy={() => copyText(command)} />
      </div>
      <code className="block pr-3 font-mono text-xs wrap-anywhere">
        <WholeWords text={command} />
      </code>
    </div>
  );
}
