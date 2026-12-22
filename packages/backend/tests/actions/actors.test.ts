import { eq } from "drizzle-orm";
import { beforeEach, expect, test } from "vitest";
import { ZodError } from "zod";
import { CLIENT_ACTOR_ID, createActorId } from "../../src/actions/actors.ts";
import { ActorNotFoundError } from "../../src/actions/errors.ts";
import { createProject } from "../../src/actions/projects.ts";
import { createTask, updateTask } from "../../src/actions/tasks.ts";
import { openDatabase, type Database } from "../../src/database/client.ts";
import { actors } from "../../src/database/schema.ts";

const SESSION_ID = "060e33c3-bb78-44b0-8adb-45f7aaaa7cca";

let database: Database;

beforeEach(() => {
  database = openDatabase(":memory:");
});

function readActor(actorId: string) {
  return database.select().from(actors).where(eq(actors.id, actorId)).get();
}

test("an actor is registered with its tool and its session", () => {
  const actorId = createActorId(database, { tool: "claude-code", sessionId: SESSION_ID });

  expect(actorId).toMatch(/^agent-[0-9a-f]{8}$/);
  expect(readActor(actorId)).toMatchObject({
    id: actorId,
    tool: "claude-code",
    sessionId: SESSION_ID,
  });
});

test("the same tool and session always give the same actor id", () => {
  const actorId = createActorId(database, { tool: "claude-code", sessionId: SESSION_ID });

  expect(createActorId(database, { tool: "claude-code", sessionId: SESSION_ID })).toBe(actorId);
  expect(createActorId(database, { tool: "other", sessionId: SESSION_ID })).not.toBe(actorId);
});

test("an actor without a session gets a new actor id each time", () => {
  const actorId = createActorId(database, { tool: "other" });

  expect(createActorId(database, { tool: "other" })).not.toBe(actorId);
  expect(readActor(actorId)).toMatchObject({ tool: "other", sessionId: null });
});

test("an actor of Claude Code is refused without the UUID of its session", () => {
  for (const sessionId of [undefined, "474017038337", "${CLAUDE_CODE_SESSION_ID}"]) {
    expect(() => createActorId(database, { tool: "claude-code", sessionId })).toThrow(ZodError);
  }
});

test("an actor of another tool takes a session id that is not a UUID", () => {
  const actorId = createActorId(database, { tool: "other", sessionId: "42" });

  expect(readActor(actorId)).toMatchObject({ tool: "other", sessionId: "42" });
});

test("the actor of the client exists from the start and its tool cannot be registered", () => {
  expect(readActor(CLIENT_ACTOR_ID)).toMatchObject({ tool: "client" });
  // @ts-expect-error the tool of the client is not an accepted input
  expect(() => createActorId(database, { tool: "client" })).toThrow(ZodError);
  // @ts-expect-error an unknown tool is not an accepted input
  expect(() => createActorId(database, { tool: "codex" })).toThrow(ZodError);
});

test("a write accepts a registered actor id and refuses an unknown one", () => {
  const actorId = createActorId(database, { tool: "claude-code", sessionId: SESSION_ID });

  expect(createTask(database, { actorId, title: "Ship the feature" })).toBe(1);
  expect(() => createTask(database, { actorId: "agent-00000000", title: "Ship it" })).toThrow(
    ActorNotFoundError,
  );
});

test("a write that changes nothing still refuses an unknown actor id", () => {
  const actorId = createActorId(database, { tool: "claude-code", sessionId: SESSION_ID });
  const taskId = createTask(database, { actorId, title: "Ship the feature" });

  expect(() =>
    updateTask(database, { actorId: "agent-00000000", taskId, title: "Ship the feature" }),
  ).toThrow(ActorNotFoundError);
  expect(() => createProject(database, { actorId: "agent-00000000", name: "billing" })).toThrow(
    ActorNotFoundError,
  );
});
