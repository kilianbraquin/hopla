import { fileURLToPath } from "node:url";
import { serveStatic } from "@hono/node-server/serve-static";
import { createMcpHonoApp } from "@modelcontextprotocol/hono";
import { createMcpHandler } from "@modelcontextprotocol/server";
import type { Context, MiddlewareHandler } from "hono";
import { createApiRoutes } from "./api/routes.ts";
import { MCP_SERVER_PATH } from "./coding-agent-setup.ts";
import type { Database } from "./database/client.ts";
import { createMcpServer } from "./mcp/server.ts";
import { createSynchronizer } from "./synchronization/synchronizer.ts";
import { HOPLA_VERSION } from "./version.ts";

const CLIENT_BUILD_FOLDER = fileURLToPath(new URL("../../client/dist", import.meta.url));

// Vite names the files of this folder after their content: a new build never reuses a name.
const HASHED_ASSETS_PATH = "/assets/*";
const CACHED_FOREVER = "public, max-age=31536000, immutable";

// Without it, a browser keeps a page for a part of its age, and shows the previous build
// after a new one.
const REVALIDATED_ON_EVERY_USE = "no-cache";

function cacheControl(value: string): MiddlewareHandler {
  return async (context, next) => {
    await next();
    if (context.res.ok) {
      context.header("Cache-Control", value);
    }
  };
}

export function createApp(
  database: Database,
  clientBuildFolder = CLIENT_BUILD_FOLDER,
  synchronizer = createSynchronizer(database),
) {
  // The backend serves the client too: the origin a session reaches the MCP server on is the
  // one of the application.
  const mcpHandler = createMcpHandler(({ requestInfo }) => {
    if (requestInfo === undefined) {
      throw new Error("The MCP server was reached without an HTTP request");
    }
    return createMcpServer(database, new URL(requestInfo.url).origin);
  });

  return createMcpHonoApp()
    .get("/health", (context) => context.json({ status: "ok", version: HOPLA_VERSION }))
    .all(MCP_SERVER_PATH, (context: Context) =>
      mcpHandler.fetch(context.req.raw, { parsedBody: context.get("parsedBody") }),
    )
    .route("/api", createApiRoutes(database, synchronizer))
    .all("/api/*", (context) => context.notFound())
    .get(HASHED_ASSETS_PATH, cacheControl(CACHED_FOREVER), serveStatic({ root: clientBuildFolder }))
    .get(HASHED_ASSETS_PATH, (context) => context.notFound())
    .get("*", cacheControl(REVALIDATED_ON_EVERY_USE), serveStatic({ root: clientBuildFolder }))
    .get("*", serveStatic({ root: clientBuildFolder, path: "index.html" }));
}
