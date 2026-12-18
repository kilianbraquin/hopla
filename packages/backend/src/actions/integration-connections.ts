import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "../database/client.ts";
import { integrationConnections } from "../database/schema.ts";
import { integrationIdSchema } from "./settings.ts";

export const getIntegrationConnectionInput = z.strictObject({ integrationId: integrationIdSchema });

// The value is the one the integration stored, which only the integration knows the shape of.
export function getIntegrationConnection(
  database: Database,
  input: z.input<typeof getIntegrationConnectionInput>,
): unknown {
  const { integrationId } = getIntegrationConnectionInput.parse(input);

  return database
    .select()
    .from(integrationConnections)
    .where(eq(integrationConnections.integrationId, integrationId))
    .get()?.value;
}
