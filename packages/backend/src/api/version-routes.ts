import { Hono } from "hono";
import { HOPLA_VERSION } from "../version.ts";

export function createVersionRoutes() {
  return new Hono().get("/version", (context) => context.json({ version: HOPLA_VERSION }, 200));
}
