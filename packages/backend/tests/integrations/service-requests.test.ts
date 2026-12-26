import { expect, test } from "vitest";
import { requestService } from "../../src/integrations/service-requests.ts";

const URL = "https://service.test/items";

function answerWhoseBodyFailsWith(error: Error): typeof fetch {
  return async () =>
    new Response(
      new ReadableStream({
        start(controller) {
          controller.error(error);
        },
      }),
    );
}

test("the body of an answer can be read once the request is over", async () => {
  const response = await requestService(URL, {}, async () => Response.json({ id: 12 }));

  expect(response).toBeInstanceOf(Response);
  expect(response !== "unreachable" && (await response.json())).toEqual({ id: 12 });
});

test.each([
  new TypeError("terminated"),
  new DOMException("The operation timed out", "TimeoutError"),
])("a service whose body stops with %o is unreachable", async (error) => {
  expect(await requestService(URL, {}, answerWhoseBodyFailsWith(error))).toBe("unreachable");
});

test.each([429, 500, 502, 503])(
  "a service that answers with a %i is unreachable",
  async (status) => {
    expect(await requestService(URL, {}, async () => new Response(null, { status }))).toBe(
      "unreachable",
    );
  },
);

test("a body that fails for another reason than the network fails the request", async () => {
  await expect(
    requestService(URL, {}, answerWhoseBodyFailsWith(new Error("unexpected"))),
  ).rejects.toThrow("unexpected");
});
