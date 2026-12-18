import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { createLinkPageReader, type LinkPageReader } from "../link-pages/link-pages.ts";

const linkPageQuery = z.strictObject({ url: z.url({ protocol: /^https?$/ }) });

export function createLinkPageRoutes(readLinkPage: LinkPageReader = createLinkPageReader()) {
  return new Hono().get("/link-pages", zValidator("query", linkPageQuery), async (context) => {
    const { url } = context.req.valid("query");
    const reading = await readLinkPage(url);
    if (reading.status === "private") {
      return context.json({ error: `The link ${url} leads to a private network` }, 404);
    }
    if (reading.status === "unreachable") {
      return context.json({ status: reading.status }, 502);
    }
    return context.json(reading.page, 200);
  });
}
