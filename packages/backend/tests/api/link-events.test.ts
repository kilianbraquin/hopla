import { beforeEach, expect, test } from "vitest";
import { listFollowedLinks } from "../../src/actions/followed-links.ts";
import { recordLinkEvents } from "../../src/actions/link-events.ts";
import { updateSettings } from "../../src/actions/settings.ts";
import { createTask } from "../../src/actions/tasks.ts";
import { TEST_HOST } from "../test-app.ts";
import { ACTOR_ID, openApiWithSampleTasks, type SampleApi } from "./sample-api.ts";

let api: SampleApi;
let taskId: number;

beforeEach(() => {
  api = openApiWithSampleTasks();
  updateSettings(api.database, { enabledIntegrations: ["github"] });
  taskId = createTask(api.database, {
    actorId: ACTOR_ID,
    title: "Ship the export",
    status: "WAITING",
    waitingFor: { kind: "linkActivity" },
    links: ["https://github.com/acme/api/pull/87"],
  });
  for (const { linkId, followedSince } of listFollowedLinks(api.database, {
    integrationId: "github",
  })) {
    recordLinkEvents(api.database, {
      linkId,
      followedSince,
      lastReadPosition: null,
      events: [
        {
          externalId: "comment-1",
          event: { kind: "comment" },
          author: { name: "ada", isBot: false },
          occurredAt: new Date("2027-01-04T10:00:00Z"),
        },
      ],
    });
  }
});

async function patchLinkEvents(body: unknown): Promise<Response> {
  return api.app.request("/api/link-events", {
    method: "PATCH",
    headers: { host: TEST_HOST, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

async function getLinkEvents(): Promise<{ id: number }[]> {
  const task = await (await api.get(`/api/tasks/${taskId}`)).json();
  return task.waitingFor.links[0].events;
}

test("PATCH /api/link-events marks events as seen, and as not seen again", async () => {
  const events = await getLinkEvents();
  const ids = events.map(({ id }) => id);
  expect(events).toMatchObject([{ kind: "comment", author: { name: "ada", isBot: false } }]);

  const seen = await patchLinkEvents({ ids, seen: true });
  expect(seen.status).toBe(204);
  expect(await getLinkEvents()).toEqual([]);

  const notSeen = await patchLinkEvents({ ids, seen: false });
  expect(notSeen.status).toBe(204);
  expect(await getLinkEvents()).toEqual(events);
});

test("PATCH /api/link-events answers 204 for an event that is gone and 400 without telling what to change", async () => {
  const gone = await patchLinkEvents({ ids: [999], seen: true });
  const withoutChange = await patchLinkEvents({ ids: [1] });

  expect(gone.status).toBe(204);
  expect(withoutChange.status).toBe(400);
  expect(await getLinkEvents()).toHaveLength(1);
});
