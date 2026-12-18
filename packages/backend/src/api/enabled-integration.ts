import type { MiddlewareHandler } from "hono";
import { getSettings, type IntegrationId } from "../actions/settings.ts";
import type { Database } from "../database/client.ts";

export function requireEnabledIntegration(
  database: Database,
  integrationId: IntegrationId,
): MiddlewareHandler {
  return async (context, next) => {
    if (!getSettings(database).enabledIntegrations.includes(integrationId)) {
      return context.json({ error: `The ${integrationId} integration is disabled` }, 409);
    }
    await next();
  };
}
