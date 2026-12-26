import { afterEach, expect, test, vi } from "vitest";
import { requestService } from "../../src/integrations/service-requests.ts";

const URL = "https://service.test/items";

afterEach(() => {
  vi.restoreAllMocks();
});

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

  expect(response !== "unreachable" && (await response.json())).toEqual({ id: 12 });
});

test.each([
  new TypeError("terminated"),
  new DOMException("The operation timed out", "TimeoutError"),
])("a service whose body stops with %o is unreachable", async (error) => {
  expect(await requestService(URL, {}, answerWhoseBodyFailsWith(error))).toBe("unreachable");
});

test("a service that limits the requests is unreachable", async () => {
  expect(await requestService(URL, {}, async () => new Response(null, { status: 429 }))).toBe(
    "unreachable",
  );
});

test.each([500, 502, 503])(
  "a service that answers with a %i is unreachable and logged",
  async (status) => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await requestService(URL, {}, async () => new Response(null, { status }))).toBe(
      "unreachable",
    );
    expect(logError).toHaveBeenCalledWith(
      `https://service.test/items answered with status ${status}`,
    );
  },
);

test("a body that fails for another reason than the network fails the request", async () => {
  await expect(
    requestService(URL, {}, answerWhoseBodyFailsWith(new Error("unexpected"))),
  ).rejects.toThrow("unexpected");
});
