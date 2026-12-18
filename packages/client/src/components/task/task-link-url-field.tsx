import { cn } from "cn";
import { useState } from "react";
import { flushSync } from "react-dom";
import { LinkServiceIcon, WebIcon } from "@/components/task/task-link-icon";
import { WrappingTextField } from "@/components/wrapping-text-field";
import { recognizeLink } from "@/lib/links";
import { m } from "@/paraglide/messages.js";

function isUrl(value: string): boolean {
  return URL.canParse(value);
}

export function LinkUrlField({
  url,
  placeholder,
  className,
  onSave,
  onCancel,
}: {
  url: string;
  placeholder?: string;
  className: string;
  onSave: (newUrl: string) => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(url);
  const [isInvalid, setIsInvalid] = useState(false);
  const newUrl = draft.trim();
  const recognizedLink = isUrl(newUrl) ? recognizeLink(newUrl) : null;
  return (
    <div
      className={cn(
        className,
        // Positioned, so that the highlight of the next row does not cover its ring.
        "relative items-start bg-muted ring-[3px] ring-ring/50 has-aria-invalid:ring-destructive/50",
      )}
    >
      <span className="flex h-[1lh] shrink-0 items-center [&>svg]:size-4">
        {recognizedLink === null ? (
          <WebIcon />
        ) : (
          <LinkServiceIcon service={recognizedLink.service} />
        )}
      </span>
      <WrappingTextField
        autoFocus
        label={m.link_url_field()}
        placeholder={placeholder}
        inputMode="url"
        autoCapitalize="off"
        spellCheck={false}
        aria-invalid={isInvalid}
        className="break-all placeholder:text-muted-foreground/70"
        value={draft}
        onChange={(newDraft) => {
          setDraft(newDraft);
          setIsInvalid(false);
        }}
        onFocus={(event) => {
          const end = event.currentTarget.value.length;
          event.currentTarget.setSelectionRange(end, end);
        }}
        onBlur={() => {
          if (isUrl(newUrl) && newUrl !== url) {
            onSave(newUrl);
          } else {
            onCancel();
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            if (newUrl === "" || isUrl(newUrl)) {
              event.currentTarget.blur();
            } else {
              setIsInvalid(true);
            }
          }
          if (event.key === "Escape") {
            // The blur must find no draft left to save.
            flushSync(() => setDraft(url));
            event.currentTarget.blur();
          }
        }}
      />
    </div>
  );
}
