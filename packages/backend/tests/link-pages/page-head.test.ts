import { expect, test } from "vitest";
import { readPageHead } from "../../src/link-pages/page-head.ts";

const encoder = new TextEncoder();

function streamOf(...chunks: string[]): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
}

test("readPageHead reads the title of the page", async () => {
  const head = await readPageHead(
    streamOf("<!doctype html><html><head><title>Favicon - Wikipedia</title></head></html>"),
  );

  expect(head.title).toBe("Favicon - Wikipedia");
});

test("readPageHead decodes the entities of the title and collapses its whitespace", async () => {
  const head = await readPageHead(
    streamOf(
      "<head><title>\n  Acme : l&#x27;atelier &amp; la boutique &lt;en ligne&gt;\n</title></head>",
    ),
  );

  expect(head.title).toBe("Acme : l'atelier & la boutique <en ligne>");
});

test("readPageHead reads a title that arrives in several chunks", async () => {
  const head = await readPageHead(
    streamOf("<head><tit", "le>Getting ", "Started | Vi", "te</title>"),
  );

  expect(head.title).toBe("Getting Started | Vite");
});

test.each(["<head></head>", "<head><title>  </title></head>"])(
  "readPageHead finds no title in %s",
  async (html) => {
    const head = await readPageHead(streamOf(html));

    expect(head.title).toBeNull();
  },
);

test("readPageHead keeps the first title of the head", async () => {
  const head = await readPageHead(
    streamOf("<head><title>First</title><title>Second</title></head>"),
  );

  expect(head.title).toBe("First");
});

test("readPageHead leaves out a title of the body", async () => {
  const head = await readPageHead(
    streamOf("<head></head><body><svg><title>Logo</title></svg></body>"),
  );

  expect(head.title).toBeNull();
});

test("readPageHead lists the icons the page declares", async () => {
  const head = await readPageHead(
    streamOf(`<head>
      <link rel="stylesheet" href="/site.css">
      <link rel="icon" href="/favicon.svg" type="image/svg+xml">
      <link rel="Shortcut Icon" href="/favicon.ico">
      <link rel=icon href=/favicon-32.png sizes=32x32 media="(prefers-color-scheme: dark)">
      <link rel="apple-touch-icon" href="/apple-touch-icon.png">
      <link rel="mask-icon" href="/mask.svg">
      <link rel="icon">
    </head>`),
  );

  expect(head.icons).toEqual([
    { href: "/favicon.svg", type: "image/svg+xml", sizes: undefined, media: undefined },
    { href: "/favicon.ico", type: undefined, sizes: undefined, media: undefined },
    {
      href: "/favicon-32.png",
      type: undefined,
      sizes: "32x32",
      media: "(prefers-color-scheme: dark)",
    },
  ]);
});

test("readPageHead leaves the page unread after its head", async () => {
  let isCanceled = false;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode("<head><title>Docs</title></head><body>"));
    },
    pull(controller) {
      controller.enqueue(encoder.encode("<p>A paragraph of the body</p>"));
    },
    cancel() {
      isCanceled = true;
    },
  });

  const head = await readPageHead(body);

  expect(head.title).toBe("Docs");
  expect(isCanceled).toBe(true);
});

test("readPageHead gives up on a head that does not end", async () => {
  const megabyteOfScript = encoder.encode("/".repeat(1024 * 1024));
  let enqueuedChunkCount = 0;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode("<head><script>"));
    },
    pull(controller) {
      enqueuedChunkCount += 1;
      controller.enqueue(megabyteOfScript);
    },
  });

  const head = await readPageHead(body);

  expect(head).toEqual({ title: null, icons: [] });
  expect(enqueuedChunkCount).toBeLessThan(5);
});
