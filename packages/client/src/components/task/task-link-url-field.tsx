import { cn } from "cn";
import { useState } from "react";
import { flushSync } from "react-dom";
import { LinkServiceIcon, WebIcon } from "@/components/task/task-link-icon";
import { LINK_ROW_CLASS_NAME, LINK_ROW_ICON_CLASS_NAME } from "@/components/task/task-link-row";
import { WrappingTextField } from "@/components/wrapping-text-field";
import { recognizeLink } from "@/lib/links";
import { m } from "@/paraglide/messages.js";

// Tested before the text is parsed: `URL` takes the host of `example.com:8080` for a scheme.
// The last part of the host has a letter, which leaves out a number and an IP address, whose server
// often answers in http alone.
const ADDRESS_WITHOUT_SCHEME =
  /^(?:[^\s:/?#@.]+\.)+(?=[^\s:/?#@.]*\p{Letter})[^\s:/?#@.]+(?::\d+)?(?:[/?#]\S*)?$/u;

function completeScheme(address: string): string {
  return ADDRESS_WITHOUT_SCHEME.test(address) ? `https://${address}` : address;
}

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
  const address = draft.trim();
  // A saved link can have no scheme: completing it would save a change the user did not make.
  const newUrl = address === url ? url : completeScheme(address);
  const recognizedLink = isUrl(newUrl) ? recognizeLink(newUrl) : null;
  return (
    <div
      className={cn(
        LINK_ROW_CLASS_NAME,
        className,
        "bg-muted ring-[3px] ring-ring/50 has-aria-invalid:ring-destructive/50",
      )}
    >
      <span className={LINK_ROW_ICON_CLASS_NAME}>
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
