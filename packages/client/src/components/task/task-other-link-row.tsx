import { cn } from "cn";
import { useState, type ComponentProps } from "react";
import { LinkServiceIcon, WebIcon } from "@/components/task/task-link-icon";
import { LinkRow } from "@/components/task/task-link-row";
import { useLinkPage } from "@/lib/link-pages";
import { recognizeLink, type RecognizedLink, splitLinkAddress } from "@/lib/links";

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

function RecognizedLinkRow({
  link,
  ...rowProps
}: { url: string; link: RecognizedLink } & ComponentProps<"a">) {
  return (
    <LinkRow {...rowProps} icon={<LinkServiceIcon service={link.service} />}>
      <span className="flex items-baseline gap-1.5">
        <span className="truncate">{link.label}</span>
        {link.details !== undefined && (
          <span className="shrink-0 text-xs text-muted-foreground">{link.details}</span>
        )}
      </span>
    </LinkRow>
  );
}

function UnrecognizedLinkRow({ url, ...anchorProps }: { url: string } & ComponentProps<"a">) {
  const { data: page } = useLinkPage(url);
  const faviconUrl = page?.faviconUrl;
  const title = page?.title ?? null;
  const { host, path } = splitLinkAddress(url);
  return (
    <LinkRow
      {...anchorProps}
      url={url}
      icon={
        faviconUrl === undefined ? <WebIcon /> : <LinkFavicon key={faviconUrl} url={faviconUrl} />
      }
    >
      {title === null ? (
        <span className="truncate text-muted-foreground">
          <span className="text-foreground">{host}</span>
          {path}
        </span>
      ) : (
        <>
          <span className="truncate">{title}</span>
          <span className="truncate text-xs text-muted-foreground">
            {host}
            {path}
          </span>
        </>
      )}
    </LinkRow>
  );
}

export function OtherLinkRow({ url, ...anchorProps }: { url: string } & ComponentProps<"a">) {
  const recognizedLink = recognizeLink(url);
  return recognizedLink === null ? (
    <UnrecognizedLinkRow {...anchorProps} url={url} />
  ) : (
    <RecognizedLinkRow {...anchorProps} url={url} link={recognizedLink} />
  );
}
