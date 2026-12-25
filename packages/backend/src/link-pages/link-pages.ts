import { isNetworkFailure } from "../integrations/network-failures.ts";
import { defaultFaviconUrl, listDeclaredFaviconUrls } from "./favicons.ts";
import { readPageHead, type DeclaredIcon } from "./page-head.ts";
import { createPublicFetch } from "./public-fetch.ts";
import { findSiteNetwork, type SiteNetwork } from "./site-networks.ts";

/** @internal */
export type LinkPage = { title: string | null; faviconUrl: string };

// A site that answers with an error status refuses the page, but its error page still names
// its icon. A page of a private network is not read: a link would have the backend ask a
// machine that only it can reach.
/** @internal */
export type LinkPageReading =
  | { status: "read" | "refused"; page: LinkPage }
  | { status: "private" }
  | { status: "unreachable" };

export type LinkPageReader = (url: string) => Promise<LinkPageReading>;

type SiteNetworkFinder = (url: URL) => Promise<SiteNetwork>;

type PageAnswer = { pageUrl: URL; response: Response };

const ANSWER_DEADLINE_IN_MILLISECONDS = 5_000;
const KEPT_PAGE_LIFETIME_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const HTML_CONTENT_TYPES = ["text/html", "application/xhtml+xml"];
const REDIRECT_STATUSES = [301, 302, 303, 307, 308];
const REDIRECT_LIMIT = 10;

const fetchFromPublicNetwork = createPublicFetch();

function isHtml(response: Response): boolean {
  const contentType = response.headers.get("content-type") ?? "";
  return HTML_CONTENT_TYPES.some((htmlContentType) => contentType.startsWith(htmlContentType));
}

function hostnameWithoutWww({ hostname }: URL): string {
  return hostname.startsWith("www.") ? hostname.slice("www.".length) : hostname;
}

// A page behind a sign-in redirects to the site that signs in, whose title says nothing of
// the page.
function isOnSameSite(firstUrl: URL, secondUrl: URL): boolean {
  return hostnameWithoutWww(firstUrl) === hostnameWithoutWww(secondUrl);
}

// Follows the redirects itself: each of them may lead to a private network.
async function requestPage(
  linkUrl: URL,
  fetchPage: typeof fetch,
  findNetwork: SiteNetworkFinder,
): Promise<PageAnswer | "private" | "unreachable"> {
  const signal = AbortSignal.timeout(ANSWER_DEADLINE_IN_MILLISECONDS);
  let pageUrl = linkUrl;
  for (let redirectCount = 0; redirectCount <= REDIRECT_LIMIT; redirectCount += 1) {
    const network = await findNetwork(pageUrl);
    if (network !== "public") {
      return network === "private" ? "private" : "unreachable";
    }
    const response = await fetchPage(pageUrl, {
      headers: { accept: "text/html" },
      redirect: "manual",
      signal,
    });
    const location = response.headers.get("location");
    if (!REDIRECT_STATUSES.includes(response.status) || location === null) {
      return { pageUrl, response };
    }
    await response.body?.cancel();
    if (!URL.canParse(location, pageUrl)) {
      return "unreachable";
    }
    pageUrl = new URL(location, pageUrl);
  }
  return "unreachable";
}

// The browser of the user loads the favicon: one of a private network would have it ask a
// machine of that network.
async function chooseFaviconUrl(
  icons: DeclaredIcon[],
  pageUrl: URL,
  findNetwork: SiteNetworkFinder,
): Promise<string> {
  const declaredFaviconUrls = listDeclaredFaviconUrls(icons, pageUrl);
  const networks = await Promise.all(
    declaredFaviconUrls.map((faviconUrl) => findNetwork(new URL(faviconUrl))),
  );
  const sharpestPublicFaviconUrl = declaredFaviconUrls.find(
    (_faviconUrl, index) => networks[index] === "public",
  );
  return sharpestPublicFaviconUrl ?? defaultFaviconUrl(pageUrl);
}

async function readAnsweredPage(
  linkUrl: URL,
  { pageUrl, response }: PageAnswer,
  findNetwork: SiteNetworkFinder,
): Promise<LinkPage> {
  if (response.body === null || !isHtml(response)) {
    await response.body?.cancel();
    return { title: null, faviconUrl: defaultFaviconUrl(pageUrl) };
  }
  const { title, icons } = await readPageHead(response.body);
  return {
    title: response.ok && isOnSameSite(linkUrl, pageUrl) ? title : null,
    faviconUrl: await chooseFaviconUrl(icons, pageUrl, findNetwork),
  };
}

/** @internal */
export async function readLinkPage(
  url: string,
  fetchPage: typeof fetch = fetchFromPublicNetwork,
  findNetwork: SiteNetworkFinder = findSiteNetwork,
): Promise<LinkPageReading> {
  const linkUrl = new URL(url);
  try {
    const answer = await requestPage(linkUrl, fetchPage, findNetwork);
    if (answer === "private" || answer === "unreachable") {
      return { status: answer };
    }
    return {
      status: answer.response.ok ? "read" : "refused",
      page: await readAnsweredPage(linkUrl, answer, findNetwork),
    };
  } catch (error) {
    if (isNetworkFailure(error)) {
      return { status: "unreachable" };
    }
    throw error;
  }
}

export type KeptLinkPages = Map<string, { page: LinkPage; expiresAt: number }>;

// The backend may run for months: the page of a link that is no longer shown would stay kept.
function forgetExpiredPages(keptPages: KeptLinkPages): void {
  const now = Date.now();
  for (const [url, { expiresAt }] of keptPages) {
    if (expiresAt <= now) {
      keptPages.delete(url);
    }
  }
}

// Keeps a page that was read for a day, in memory: its title and its icon hardly change. A
// page that was not read is asked for again the next time.
export function createLinkPageReader(
  readPage: LinkPageReader = readLinkPage,
  keptPages: KeptLinkPages = new Map(),
): LinkPageReader {
  return async (url) => {
    const keptPage = keptPages.get(url);
    if (keptPage !== undefined && keptPage.expiresAt > Date.now()) {
      return { status: "read", page: keptPage.page };
    }
    const reading = await readPage(url);
    if (reading.status === "read") {
      forgetExpiredPages(keptPages);
      keptPages.set(url, {
        page: reading.page,
        expiresAt: Date.now() + KEPT_PAGE_LIFETIME_IN_MILLISECONDS,
      });
    }
    return reading;
  };
}
