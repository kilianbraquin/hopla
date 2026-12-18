import { expect, test } from "vitest";
import { defaultFaviconUrl, listDeclaredFaviconUrls } from "../../src/link-pages/favicons.ts";
import type { DeclaredIcon } from "../../src/link-pages/page-head.ts";

const PAGE_URL = new URL("https://docs.example.com/guides/start?tab=1");

function icon(href: string, properties: Partial<DeclaredIcon> = {}): DeclaredIcon {
  return { href, type: undefined, sizes: undefined, media: undefined, ...properties };
}

test("defaultFaviconUrl is the favicon.ico of the site of the page", () => {
  expect(defaultFaviconUrl(PAGE_URL)).toBe("https://docs.example.com/favicon.ico");
});

test("listDeclaredFaviconUrls lists the icons of the page, the sharpest first", () => {
  const icons = [
    icon("/favicon-16.png", { sizes: "16x16" }),
    icon("/favicon.ico"),
    icon("/favicon-64.png", { sizes: "64x64" }),
    icon("/favicon.svg"),
  ];

  expect(listDeclaredFaviconUrls(icons, PAGE_URL)).toEqual([
    "https://docs.example.com/favicon.svg",
    "https://docs.example.com/favicon-64.png",
    "https://docs.example.com/favicon.ico",
    "https://docs.example.com/favicon-16.png",
  ]);
});

test.each([
  ["/icons/favicon.png", "https://docs.example.com/icons/favicon.png"],
  ["favicon.png", "https://docs.example.com/guides/favicon.png"],
  ["//cdn.example.com/favicon.png", "https://cdn.example.com/favicon.png"],
  ["https://static.example.net/favicon.png", "https://static.example.net/favicon.png"],
])("listDeclaredFaviconUrls resolves %s from the address of the page", (href, faviconUrl) => {
  expect(listDeclaredFaviconUrls([icon(href)], PAGE_URL)[0]).toBe(faviconUrl);
});

test("listDeclaredFaviconUrls prefers an icon that scales", () => {
  const icons = [
    icon("/favicon-32.png", { sizes: "32x32" }),
    icon("/favicon", { type: "image/svg+xml" }),
    icon("/favicon.ico"),
  ];

  expect(listDeclaredFaviconUrls(icons, PAGE_URL)[0]).toBe("https://docs.example.com/favicon");
});

test("listDeclaredFaviconUrls tells an icon that scales from its extension", () => {
  const icons = [icon("/favicon.ico"), icon("/favicon.svg")];

  expect(listDeclaredFaviconUrls(icons, PAGE_URL)[0]).toBe("https://docs.example.com/favicon.svg");
});

test("listDeclaredFaviconUrls prefers the smallest of the icons wide enough to be sharp", () => {
  const icons = [
    icon("/favicon-16.png", { sizes: "16x16" }),
    icon("/favicon-192.png", { sizes: "192x192" }),
    icon("/favicon.ico"),
    icon("/favicon-48.png", { sizes: "48x48" }),
  ];

  expect(listDeclaredFaviconUrls(icons, PAGE_URL)[0]).toBe(
    "https://docs.example.com/favicon-48.png",
  );
});

test("listDeclaredFaviconUrls counts the widest size of an icon that holds several", () => {
  const icons = [
    icon("/favicon-24.png", { sizes: "24x24" }),
    icon("/favicon.ico", { sizes: "16x16 32x32" }),
  ];

  expect(listDeclaredFaviconUrls(icons, PAGE_URL)[0]).toBe("https://docs.example.com/favicon.ico");
});

test("listDeclaredFaviconUrls prefers an icon whose width is not told to one that is stretched", () => {
  const icons = [icon("/favicon-16.png", { sizes: "16x16" }), icon("/favicon.png")];

  expect(listDeclaredFaviconUrls(icons, PAGE_URL)[0]).toBe("https://docs.example.com/favicon.png");
});

test("listDeclaredFaviconUrls prefers the widest of the icons that are stretched", () => {
  const icons = [
    icon("/favicon-16.png", { sizes: "16x16" }),
    icon("/favicon-24.png", { sizes: "24x24" }),
  ];

  expect(listDeclaredFaviconUrls(icons, PAGE_URL)[0]).toBe(
    "https://docs.example.com/favicon-24.png",
  );
});

test("listDeclaredFaviconUrls keeps the first of the icons that are as sharp", () => {
  const icons = [icon("/first.png"), icon("/second.png")];

  expect(listDeclaredFaviconUrls(icons, PAGE_URL)[0]).toBe("https://docs.example.com/first.png");
});

test("listDeclaredFaviconUrls leaves out an icon declared for a light color scheme", () => {
  const icons = [
    icon("/favicon-light.svg", { media: "(prefers-color-scheme: light)" }),
    icon("/favicon-dark.png", { media: "(prefers-color-scheme: dark)" }),
  ];

  expect(listDeclaredFaviconUrls(icons, PAGE_URL)[0]).toBe(
    "https://docs.example.com/favicon-dark.png",
  );
});

test("listDeclaredFaviconUrls leaves out an icon that is not on the web", () => {
  const icons = [icon("data:image/png;base64,iVBORw0KGgo="), icon("http://[")];

  expect(listDeclaredFaviconUrls(icons, PAGE_URL)).toEqual([]);
});
