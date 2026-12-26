import { afterEach, expect, test, vi } from "vitest";
import { requestService } from "../../src/integrations/service-requests.ts";

const URL = "https://service.test/items";
const REQUEST = { method: "GET" as const, description: "the reading of the items", headers: {} };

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
  const response = await requestService(URL, REQUEST, async () => Response.json({ id: 12 }));

  expect(response !== "unreachable" && (await response.json())).toEqual({ id: 12 });
});

test("requestService sends its request with a deadline", async () => {
  const signals: unknown[] = [];

  await requestService(URL, REQUEST, async (_input, init) => {
    signals.push(init?.signal);
    return Response.json({ id: 12 });
  });

  expect(signals).toEqual([expect.any(AbortSignal)]);
});

test.each([
  new TypeError("fetch failed"),
  new DOMException("The operation timed out", "TimeoutError"),
])("a service whose request fails with %o is unreachable", async (error) => {
  expect(
    await requestService(URL, REQUEST, async () => {
      throw error;
    }),
  ).toBe("unreachable");
});

test("a request that fails for another reason than the network fails", async () => {
  await expect(
    requestService(URL, REQUEST, async () => {
      throw new Error("unexpected");
    }),
  ).rejects.toThrow("unexpected");
});

test.each([
  new TypeError("terminated"),
  new DOMException("The operation timed out", "TimeoutError"),
])("a service whose body stops with %o is unreachable", async (error) => {
  expect(await requestService(URL, REQUEST, answerWhoseBodyFailsWith(error))).toBe("unreachable");
});

test.each([
  new Response(null, { status: 429 }),
  new Response(null, { status: 403, headers: { "retry-after": "60" } }),
  new Response(null, { status: 403, headers: { "x-ratelimit-remaining": "0" } }),
])(
  "a service that refuses a request for its rate limit is unreachable and logged",
  async (answer) => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await requestService(URL, REQUEST, async () => answer)).toBe("unreachable");
    expect(logError).toHaveBeenCalledWith(
      "service.test refused the reading of the items for its rate limit",
    );
  },
);

test("a refusal below the rate limit is answered", async () => {
  const refusal = new Response(null, { status: 403, headers: { "x-ratelimit-remaining": "12" } });

  expect(await requestService(URL, REQUEST, async () => refusal)).toBe(refusal);
});

test.each([500, 503])(
  "a service that answers with a %i is unreachable and logged",
  async (status) => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await requestService(URL, REQUEST, async () => new Response(null, { status }))).toBe(
      "unreachable",
    );
    expect(logError).toHaveBeenCalledWith(
      `service.test answered the reading of the items with status ${status}`,
    );
  },
);

test("a body that fails for another reason than the network fails the request", async () => {
  await expect(
    requestService(URL, REQUEST, answerWhoseBodyFailsWith(new Error("unexpected"))),
  ).rejects.toThrow("unexpected");
});
