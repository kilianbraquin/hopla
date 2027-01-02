import { cn } from "cn";
import { useState, type ComponentProps } from "react";
import { LinkServiceIcon, WebIcon } from "@/components/task/task-link-icon";
import { LinkRow } from "@/components/task/task-link-row";
import { useLinkPage } from "@/lib/link-pages";
import { recognizeLink, type RecognizedLink, splitLinkAddress } from "@/lib/links";
import { m } from "@/paraglide/messages.js";

type OtherLinkRowProps = { url: string; isNotFollowedDuringWait: boolean } & ComponentProps<"a">;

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

function LinkAddressLine({
  isNotFollowedDuringWait,
  className,
  children,
}: { isNotFollowedDuringWait: boolean } & ComponentProps<"span">) {
  return (
    <span
      className={cn("flex items-baseline justify-between gap-3 text-muted-foreground", className)}
    >
      <span className="truncate">{children}</span>
      {isNotFollowedDuringWait && <span className="shrink-0 text-xs">{m.link_not_followed()}</span>}
    </span>
  );
}

function LinkAddress({
  url,
  isNotFollowedDuringWait,
}: {
  url: string;
  isNotFollowedDuringWait: boolean;
}) {
  const { host, path } = splitLinkAddress(url);
  return (
    <LinkAddressLine isNotFollowedDuringWait={isNotFollowedDuringWait} className="text-xs">
      {host}
      {path}
    </LinkAddressLine>
  );
}

function RecognizedLinkRow({
  url,
  link,
  isNotFollowedDuringWait,
  ...rowProps
}: { link: RecognizedLink } & OtherLinkRowProps) {
  return (
    <LinkRow {...rowProps} url={url} icon={<LinkServiceIcon service={link.service} />}>
      <span className="truncate">{link.label}</span>
      <LinkAddress url={url} isNotFollowedDuringWait={isNotFollowedDuringWait} />
    </LinkRow>
  );
}

function UnrecognizedLinkRow({ url, isNotFollowedDuringWait, ...anchorProps }: OtherLinkRowProps) {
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
        <LinkAddressLine isNotFollowedDuringWait={isNotFollowedDuringWait}>
          <span className="text-foreground">{host}</span>
          {path}
        </LinkAddressLine>
      ) : (
        <>
          <span className="truncate">{title}</span>
          <LinkAddress url={url} isNotFollowedDuringWait={isNotFollowedDuringWait} />
        </>
      )}
    </LinkRow>
  );
}

export function OtherLinkRow(props: OtherLinkRowProps) {
  const recognizedLink = recognizeLink(props.url);
  return recognizedLink === null ? (
    <UnrecognizedLinkRow {...props} />
  ) : (
    <RecognizedLinkRow {...props} link={recognizedLink} />
  );
}
