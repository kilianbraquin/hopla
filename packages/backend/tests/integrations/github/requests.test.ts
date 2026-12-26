import { expect, test } from "vitest";
import { z } from "zod";
import { requestGithub } from "../../../src/integrations/github/requests.ts";

const TOKEN = "gho_token";
const USER_REQUEST = {
  method: "GET" as const,
  path: "/user",
  description: "the connection check",
  answerSchema: z.object({ login: z.string() }),
};

function answerWithStatus(status: number): typeof fetch {
  return async () => new Response(null, { status });
}

test("requestGithub sends a GET with the token", async () => {
  const requests: Request[] = [];

  const reading = await requestGithub(TOKEN, USER_REQUEST, async (input, init) => {
    requests.push(new Request(input, init));
    return Response.json({ login: "ada", id: 12 });
  });

  expect(reading).toEqual({ status: "found", answer: { login: "ada" } });
  expect(requests).toHaveLength(1);
  expect(requests[0]?.method).toBe("GET");
  expect(requests[0]?.url).toBe("https://api.github.com/user");
  expect(requests[0]?.headers.get("authorization")).toBe("Bearer gho_token");
  expect(requests[0]?.headers.get("accept")).toBe("application/vnd.github+json");
});

test("requestGithub sends the body of a POST as JSON", async () => {
  const requests: Request[] = [];

  await requestGithub(
    TOKEN,
    {
      method: "POST",
      path: "/graphql",
      body: { query: "query { viewer { login } }" },
      description: "the reading of the viewer",
      answerSchema: z.unknown(),
    },
    async (input, init) => {
      requests.push(new Request(input, init));
      return Response.json({ data: { viewer: { login: "ada" } } });
    },
  );

  expect(requests[0]?.method).toBe("POST");
  expect(requests[0]?.headers.get("content-type")).toBe("application/json");
  expect(await requests[0]?.json()).toEqual({ query: "query { viewer { login } }" });
});

test("a token that GitHub does not accept is refused", async () => {
  expect(await requestGithub(TOKEN, USER_REQUEST, answerWithStatus(401))).toEqual({
    status: "refused",
  });
});

test("a GitHub that cannot be reached is unreachable", async () => {
  const reading = await requestGithub(TOKEN, USER_REQUEST, async () => {
    throw new TypeError("fetch failed");
  });

  expect(reading).toEqual({ status: "unreachable" });
});

test("requestGithub sends its request with a deadline", async () => {
  const signals: unknown[] = [];

  await requestGithub(TOKEN, USER_REQUEST, async (_input, init) => {
    signals.push(init?.signal);
    return Response.json({ login: "ada" });
  });

  expect(signals).toEqual([expect.any(AbortSignal)]);
});

test("a GitHub that does not answer in time is unreachable", async () => {
  const reading = await requestGithub(TOKEN, USER_REQUEST, async () => {
    throw new DOMException("The operation timed out", "TimeoutError");
  });

  expect(reading).toEqual({ status: "unreachable" });
});

test("an answer with another status fails with the description of its request", async () => {
  await expect(requestGithub(TOKEN, USER_REQUEST, answerWithStatus(400))).rejects.toThrow(
    "GitHub answered the connection check with status 400",
  );
});

test("an answer that its schema refuses fails", async () => {
  await expect(
    requestGithub(TOKEN, USER_REQUEST, async () => Response.json({ id: 12 })),
  ).rejects.toThrow();
});

test("a failure that is not of the network is not taken for an unreachable GitHub", async () => {
  await expect(
    requestGithub(TOKEN, USER_REQUEST, async () => {
      throw new Error("unexpected");
    }),
  ).rejects.toThrow("unexpected");
});

test.each([
  { header: "retry-after", value: "60" },
  { header: "x-ratelimit-remaining", value: "0" },
])(
  "a GitHub that forbids a request with the $header header at $value is unreachable",
  async ({ header, value }) => {
    const reading = await requestGithub(
      TOKEN,
      USER_REQUEST,
      async () => new Response(null, { status: 403, headers: { [header]: value } }),
    );

    expect(reading).toEqual({ status: "unreachable" });
  },
);

test("a request that GitHub forbids below its limits fails", async () => {
  await expect(
    requestGithub(
      TOKEN,
      USER_REQUEST,
      async () => new Response(null, { status: 403, headers: { "x-ratelimit-remaining": "12" } }),
    ),
  ).rejects.toThrow("GitHub answered the connection check with status 403");
});

test("a GitHub that answers without data for its limits is unreachable", async () => {
  const reading = await requestGithub(TOKEN, USER_REQUEST, async () =>
    Response.json(
      { data: null, errors: [{ type: "RATE_LIMITED", message: "Slow down" }] },
      { headers: { "x-ratelimit-remaining": "0" } },
    ),
  );

  expect(reading).toEqual({ status: "unreachable" });
});

test("the last answer GitHub gives before its limits is found", async () => {
  const reading = await requestGithub(TOKEN, USER_REQUEST, async () =>
    Response.json({ login: "ada" }, { headers: { "x-ratelimit-remaining": "0" } }),
  );

  expect(reading).toEqual({ status: "found", answer: { login: "ada" } });
});
