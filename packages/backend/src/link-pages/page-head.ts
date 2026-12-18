import { Parser } from "htmlparser2";

export type DeclaredIcon = {
  href: string;
  type: string | undefined;
  sizes: string | undefined;
  media: string | undefined;
};

type PageHead = { title: string | null; icons: DeclaredIcon[] };

// Some pages write a megabyte of scripts and styles before their title.
const HEAD_LIMIT_IN_BYTES = 2 * 1024 * 1024;

function isIconRelation(relation: string | undefined): boolean {
  return relation !== undefined && relation.toLowerCase().split(/\s+/).includes("icon");
}

function collapseWhitespace(text: string): string {
  return text.replaceAll(/\s+/g, " ").trim();
}

// Reads the page up to the end of its head and leaves the rest of it unread.
export async function readPageHead(body: ReadableStream<Uint8Array>): Promise<PageHead> {
  const icons: DeclaredIcon[] = [];
  let title: string | null = null;
  let openTitleText: string | null = null;
  let isTitleRead = false;
  let isHeadRead = false;

  const parser = new Parser({
    onopentag(name, attributes) {
      if (isHeadRead) {
        return;
      }
      if (name === "body") {
        isHeadRead = true;
      } else if (name === "title" && !isTitleRead) {
        openTitleText = "";
      } else if (name === "link" && isIconRelation(attributes.rel)) {
        const { href, type, sizes, media } = attributes;
        if (href !== undefined && href !== "") {
          icons.push({ href, type, sizes, media });
        }
      }
    },
    ontext(text) {
      if (openTitleText !== null) {
        openTitleText += text;
      }
    },
    onclosetag(name) {
      if (name === "title" && openTitleText !== null) {
        const titleText = collapseWhitespace(openTitleText);
        title = titleText === "" ? null : titleText;
        openTitleText = null;
        isTitleRead = true;
      } else if (name === "head") {
        isHeadRead = true;
      }
    },
  });

  const decoder = new TextDecoder();
  let readByteCount = 0;
  // Leaving the loop cancels the body: the rest of the page is not downloaded.
  for await (const chunk of body) {
    parser.write(decoder.decode(chunk, { stream: true }));
    readByteCount += chunk.byteLength;
    if (isHeadRead || readByteCount >= HEAD_LIMIT_IN_BYTES) {
      break;
    }
  }
  parser.end();

  return { title, icons };
}
