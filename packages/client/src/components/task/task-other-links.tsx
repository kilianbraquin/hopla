import { cn } from "cn";
import { useState, type ComponentProps } from "react";
import { LinkServiceIcon, WebIcon } from "@/components/task/task-link-icon";
import { useLinkPage } from "@/lib/link-pages";
import { recognizeLink, type RecognizedLink, splitLinkAddress } from "@/lib/links";

// The highlight bleeds into the padding of the card, so that a row stays aligned with the content
// of the cards above it.
export const OTHER_LINK_BOX_CLASS_NAME =
  "-mx-1.5 flex min-w-0 flex-1 gap-x-2 rounded-md px-1.5 py-1 text-sm outline-none [&>svg]:size-4";

// The favicon takes the place of the web icon once it is loaded: a site may have none at the
// address its page gives.
function LinkFavicon({ url }: { url: string }) {
  const [isLoaded, setIsLoaded] = useState(false);
  return (
    <>
      {!isLoaded && <WebIcon />}
      <img
        src={url}
        alt=""
        referrerPolicy="no-referrer"
        className={cn("size-4 shrink-0", !isLoaded && "hidden")}
        onLoad={() => setIsLoaded(true)}
      />
    </>
  );
}

function RecognizedLinkContent({ link }: { link: RecognizedLink }) {
  return (
    <>
      <LinkServiceIcon service={link.service} />
      <span className="min-w-0 truncate">{link.label}</span>
      {link.details !== undefined && (
        <span className="shrink-0 text-xs text-muted-foreground">{link.details}</span>
      )}
    </>
  );
}

function UnrecognizedLinkContent({ url }: { url: string }) {
  const { data: page } = useLinkPage(url);
  const faviconUrl = page?.faviconUrl;
  const title = page?.title ?? null;
  const { host, path } = splitLinkAddress(url);
  return (
    <>
      {faviconUrl === undefined ? <WebIcon /> : <LinkFavicon key={faviconUrl} url={faviconUrl} />}
      {title === null ? (
        <span className="min-w-0 truncate text-muted-foreground">
          <span className="text-foreground">{host}</span>
          {path}
        </span>
      ) : (
        <span className="min-w-0 truncate">{title}</span>
      )}
    </>
  );
}

export function OtherLinkRow({
  url,
  className,
  ...anchorProps
}: { url: string } & ComponentProps<"a">) {
  const recognizedLink = recognizeLink(url);
  return (
    <a
      {...anchorProps}
      href={url}
      target="_blank"
      rel="noreferrer"
      className={cn(
        OTHER_LINK_BOX_CLASS_NAME,
        "items-center hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
    >
      {recognizedLink === null ? (
        <UnrecognizedLinkContent url={url} />
      ) : (
        <RecognizedLinkContent link={recognizedLink} />
      )}
    </a>
  );
}
