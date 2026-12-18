import { openDatabase, type Database } from "../src/database/client.ts";
import { actors } from "../src/database/schema.ts";

const TEST_ACTOR_IDS = ["agent-00000001", "agent-00000002", "agent-11111111"];

// Tests assert on actor ids, so these actors get fixed ids instead of the random ones
// of createActorId.
export function openTestDatabase(path = ":memory:"): Database {
  const database = openDatabase(path);
  database
    .insert(actors)
    .values(
      TEST_ACTOR_IDS.map((id) => ({ id, tool: "claude-code" as const, createdAt: new Date() })),
    )
    .run();
  return database;
}
