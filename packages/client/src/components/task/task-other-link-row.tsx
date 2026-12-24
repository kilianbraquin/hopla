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

function LinkAddress({ url }: { url: string }) {
  const { host, path } = splitLinkAddress(url);
  return (
    <span className="truncate text-xs text-muted-foreground">
      {host}
      {path}
    </span>
  );
}

function RecognizedLinkRow({
  url,
  link,
  ...rowProps
}: { url: string; link: RecognizedLink } & ComponentProps<"a">) {
  return (
    <LinkRow {...rowProps} url={url} icon={<LinkServiceIcon service={link.service} />}>
      <span className="truncate">{link.label}</span>
      <LinkAddress url={url} />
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
          <LinkAddress url={url} />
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
