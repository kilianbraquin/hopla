import { IconCopy } from "@tabler/icons-react";
import { cn } from "cn";
import { Fragment, type ReactNode, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { m } from "@/paraglide/messages.js";

export function copyText(text: string) {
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
          className={cn("text-muted-foreground", className)}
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
      <CopyCodeButton className="absolute top-1.5 right-1.5" onCopy={copyBlock} />
    </div>
  );
}

function CopyableCode({
  code,
  className,
  children = code,
}: {
  code: string;
  className: string;
  children?: ReactNode;
}) {
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <code className="min-w-0 flex-1 font-mono text-xs leading-6 wrap-anywhere">{children}</code>
      <CopyCodeButton onCopy={() => copyText(code)} />
    </div>
  );
}

export function CodingAgentMessage({ message }: { message: string }) {
  return <CopyableCode code={message} className="px-4 py-3.5" />;
}

const SPACE_AFTER_AND_OPERATOR = /(?<=&&) /;

export function TerminalCommand({ command, className }: { command: string; className?: string }) {
  return (
    <CopyableCode code={command} className={cn("rounded-lg bg-background px-3 py-2", className)}>
      {command.split(SPACE_AFTER_AND_OPERATOR).map((step) => (
        <Fragment key={step}>
          <span className="whitespace-nowrap">{step}</span>{" "}
        </Fragment>
      ))}
    </CopyableCode>
  );
}
