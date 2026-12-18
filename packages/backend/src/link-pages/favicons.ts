import type { DeclaredIcon } from "./page-head.ts";

// A favicon is drawn 16px wide, on a screen that may have two pixels per pixel.
const SHARP_WIDTH_IN_PIXELS = 32;
const LIGHT_SCHEME_MEDIA = /prefers-color-scheme:\s*light/i;
const SVG_TYPE = "image/svg+xml";
const SIZE = /^(\d+)x\d+$/i;

type Favicon = { url: string; isScalable: boolean; width: number | null };

function widestOf(sizes: string | undefined): number | null {
  const widths = (sizes ?? "").split(/\s+/).flatMap((size) => {
    const width = SIZE.exec(size)?.[1];
    return width === undefined ? [] : [Number(width)];
  });
  return widths.length === 0 ? null : Math.max(...widths);
}

function findFavicon(icon: DeclaredIcon, pageUrl: URL): Favicon | null {
  if (!URL.canParse(icon.href, pageUrl)) {
    return null;
  }
  const url = new URL(icon.href, pageUrl);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return null;
  }
  return {
    url: url.href,
    isScalable: icon.type?.toLowerCase() === SVG_TYPE || url.pathname.endsWith(".svg"),
    width: widestOf(icon.sizes),
  };
}

// The sharpest first: one that scales, one at least as wide as it is drawn, one whose width is
// not told, then one that is stretched.
function sharpnessRankOf({ isScalable, width }: Favicon): number {
  if (isScalable) {
    return 0;
  }
  if (width === null) {
    return 2;
  }
  return width >= SHARP_WIDTH_IN_PIXELS ? 1 : 3;
}

function compareSharpness(first: Favicon, second: Favicon): number {
  const rankDifference = sharpnessRankOf(first) - sharpnessRankOf(second);
  if (rankDifference !== 0 || first.width === null || second.width === null) {
    return rankDifference;
  }
  // The lightest of the sharp ones, the least stretched of the others.
  return first.width >= SHARP_WIDTH_IN_PIXELS
    ? first.width - second.width
    : second.width - first.width;
}

export function defaultFaviconUrl(pageUrl: URL): string {
  return new URL("/favicon.ico", pageUrl).href;
}

// The sharpest first. The interface is dark: an icon declared for a light color scheme is left
// out.
export function listDeclaredFaviconUrls(icons: DeclaredIcon[], pageUrl: URL): string[] {
  return icons
    .filter(({ media }) => media === undefined || !LIGHT_SCHEME_MEDIA.test(media))
    .flatMap((icon) => findFavicon(icon, pageUrl) ?? [])
    .toSorted(compareSharpness)
    .map(({ url }) => url);
}
