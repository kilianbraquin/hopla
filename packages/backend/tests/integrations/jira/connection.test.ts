import { expect, test } from "vitest";
import {
  checkConnection,
  findAcceptedCredentials,
} from "../../../src/integrations/jira/connection.ts";
import type { JiraCredentials } from "../../../src/integrations/jira/requests.ts";

const CREDENTIALS: JiraCredentials = {
  site: "acme.atlassian.net",
  email: "ada@acme.test",
  apiToken: "secret-token",
};

const CLOUD_ID = "0b6f4c3e-1d2a-4e5f-8a9b-0c1d2e3f4a5b";
const SITE_CHECK_URL = "https://acme.atlassian.net/rest/api/3/myself";
const CLOUD_ID_URL = "https://acme.atlassian.net/_edge/tenant_info";
const ATLASSIAN_API_CHECK_URL = `https://api.atlassian.com/ex/jira/${CLOUD_ID}/rest/api/3/myself`;
const ATLASSIAN_API_SEARCH_URL = `https://api.atlassian.com/ex/jira/${CLOUD_ID}/rest/api/3/search/jql`;

function answerWithStatus(status: number): typeof fetch {
  return async () => new Response(null, { status });
}

function urlWithoutSearch(request: Request): string {
  const { origin, pathname } = new URL(request.url);
  return `${origin}${pathname}`;
}

function answerEachUrl(
  answers: Record<string, () => Response>,
  requests: Request[] = [],
): typeof fetch {
  return async (input, init) => {
    const request = new Request(input, init);
    requests.push(request);
    const answer = answers[urlWithoutSearch(request)];
    if (answer === undefined) {
      throw new Error(`No answer for ${request.url}`);
    }
    return answer();
  };
}

test("checkConnection asks the site who the credentials belong to", async () => {
  const requests: Request[] = [];

  await checkConnection(CREDENTIALS, async (input, init) => {
    requests.push(new Request(input, init));
    return new Response("{}", { status: 200 });
  });

  expect(requests).toHaveLength(1);
  expect(requests[0]?.url).toBe("https://acme.atlassian.net/rest/api/3/myself");
  expect(requests[0]?.headers.get("authorization")).toBe(
    `Basic ${btoa("ada@acme.test:secret-token")}`,
  );
});

test("checkConnection asks the Atlassian API for credentials that hold a cloud id", async () => {
  const requests: Request[] = [];

  await checkConnection({ ...CREDENTIALS, cloudId: CLOUD_ID }, async (input, init) => {
    requests.push(new Request(input, init));
    return new Response("{}", { status: 200 });
  });

  expect(requests.map((request) => request.url)).toEqual([ATLASSIAN_API_CHECK_URL]);
  expect(requests[0]?.headers.get("authorization")).toBe(
    `Basic ${btoa("ada@acme.test:secret-token")}`,
  );
});

test.each([
  { status: 200, connectionStatus: "connected" },
  { status: 401, connectionStatus: "refused" },
  { status: 403, connectionStatus: "refused" },
  { status: 404, connectionStatus: "notFound" },
])("a site that answers $status is $connectionStatus", async ({ status, connectionStatus }) => {
  expect(await checkConnection(CREDENTIALS, answerWithStatus(status))).toBe(connectionStatus);
});

test("a site that cannot be reached is unreachable", async () => {
  const status = await checkConnection(CREDENTIALS, async () => {
    throw new TypeError("fetch failed");
  });

  expect(status).toBe("unreachable");
});

test("checkConnection sends its request with a deadline", async () => {
  const signals: unknown[] = [];

  await checkConnection(CREDENTIALS, async (_input, init) => {
    signals.push(init?.signal);
    return new Response("{}", { status: 200 });
  });

  expect(signals).toEqual([expect.any(AbortSignal)]);
});

test("a site that does not answer in time is unreachable", async () => {
  const status = await checkConnection(CREDENTIALS, async () => {
    throw new DOMException("The operation timed out", "TimeoutError");
  });

  expect(status).toBe("unreachable");
});

test("an answer that says nothing about the connection fails", async () => {
  await expect(checkConnection(CREDENTIALS, answerWithStatus(400))).rejects.toThrow(
    "Jira answered the connection check with status 400",
  );
});

test("a failure that is not of the network is not taken for an unreachable site", async () => {
  await expect(
    checkConnection(CREDENTIALS, async () => {
      throw new Error("unexpected");
    }),
  ).rejects.toThrow("unexpected");
});

test("credentials the site accepts are accepted without a cloud id", async () => {
  const requests: Request[] = [];

  const acceptance = await findAcceptedCredentials(
    CREDENTIALS,
    answerEachUrl({ [SITE_CHECK_URL]: () => new Response("{}", { status: 200 }) }, requests),
  );

  expect(acceptance).toEqual({ status: "connected", credentials: CREDENTIALS });
  expect(requests).toHaveLength(1);
});

test("credentials the site refuses and the Atlassian API accepts are accepted with the cloud id of the site", async () => {
  const requests: Request[] = [];

  const acceptance = await findAcceptedCredentials(
    CREDENTIALS,
    answerEachUrl(
      {
        [SITE_CHECK_URL]: () => new Response(null, { status: 401 }),
        [CLOUD_ID_URL]: () => Response.json({ cloudId: CLOUD_ID }),
        [ATLASSIAN_API_CHECK_URL]: () => new Response("{}", { status: 200 }),
        [ATLASSIAN_API_SEARCH_URL]: () => Response.json({ issues: [] }),
      },
      requests,
    ),
  );

  expect(acceptance).toEqual({
    status: "connected",
    credentials: { ...CREDENTIALS, cloudId: CLOUD_ID },
  });
  expect(requests.map(urlWithoutSearch)).toEqual([
    SITE_CHECK_URL,
    CLOUD_ID_URL,
    ATLASSIAN_API_CHECK_URL,
    ATLASSIAN_API_SEARCH_URL,
  ]);
});

test("the cloud id of a site is asked for without the credentials", async () => {
  const requests: Request[] = [];

  await findAcceptedCredentials(
    CREDENTIALS,
    answerEachUrl(
      {
        [SITE_CHECK_URL]: () => new Response(null, { status: 401 }),
        [CLOUD_ID_URL]: () => Response.json({ cloudId: CLOUD_ID }),
        [ATLASSIAN_API_CHECK_URL]: () => new Response("{}", { status: 200 }),
        [ATLASSIAN_API_SEARCH_URL]: () => Response.json({ issues: [] }),
      },
      requests,
    ),
  );

  const cloudIdRequest = requests.find((request) => request.url === CLOUD_ID_URL);
  expect(cloudIdRequest?.headers.has("authorization")).toBe(false);
});

test("credentials that the site and the Atlassian API refuse are refused", async () => {
  const acceptance = await findAcceptedCredentials(
    CREDENTIALS,
    answerEachUrl({
      [SITE_CHECK_URL]: () => new Response(null, { status: 401 }),
      [CLOUD_ID_URL]: () => Response.json({ cloudId: CLOUD_ID }),
      [ATLASSIAN_API_CHECK_URL]: () => new Response(null, { status: 401 }),
    }),
  );

  expect(acceptance).toEqual({ status: "refused" });
});

test("credentials the Atlassian API accepts without letting them read the issues are refused", async () => {
  const acceptance = await findAcceptedCredentials(
    CREDENTIALS,
    answerEachUrl({
      [SITE_CHECK_URL]: () => new Response(null, { status: 401 }),
      [CLOUD_ID_URL]: () => Response.json({ cloudId: CLOUD_ID }),
      [ATLASSIAN_API_CHECK_URL]: () => new Response("{}", { status: 200 }),
      [ATLASSIAN_API_SEARCH_URL]: () => new Response(null, { status: 401 }),
    }),
  );

  expect(acceptance).toEqual({ status: "refused" });
});

test.each([
  { answer: "a 404", cloudIdAnswer: () => new Response(null, { status: 404 }) },
  { answer: "a 403", cloudIdAnswer: () => new Response(null, { status: 403 }) },
  { answer: "a page", cloudIdAnswer: () => new Response("<html></html>", { status: 200 }) },
  { answer: "no cloud id", cloudIdAnswer: () => Response.json({}) },
])(
  "credentials refused by a host that answers $answer for its cloud id are refused",
  async ({ cloudIdAnswer }) => {
    const acceptance = await findAcceptedCredentials(
      CREDENTIALS,
      answerEachUrl({
        [SITE_CHECK_URL]: () => new Response(null, { status: 401 }),
        [CLOUD_ID_URL]: cloudIdAnswer,
      }),
    );

    expect(acceptance).toEqual({ status: "refused" });
  },
);

test("a site that does not exist is asked for nothing else", async () => {
  const requests: Request[] = [];

  const acceptance = await findAcceptedCredentials(
    CREDENTIALS,
    answerEachUrl({ [SITE_CHECK_URL]: () => new Response(null, { status: 404 }) }, requests),
  );

  expect(acceptance).toEqual({ status: "notFound" });
  expect(requests).toHaveLength(1);
});

test("a site that cannot be reached is asked for nothing else", async () => {
  const requests: Request[] = [];

  const acceptance = await findAcceptedCredentials(
    CREDENTIALS,
    answerEachUrl(
      {
        [SITE_CHECK_URL]: () => {
          throw new TypeError("fetch failed");
        },
      },
      requests,
    ),
  );

  expect(acceptance).toEqual({ status: "unreachable" });
  expect(requests).toHaveLength(1);
});

test("an Atlassian API that cannot be reached leaves the credentials unaccepted", async () => {
  const acceptance = await findAcceptedCredentials(CREDENTIALS, async (input) => {
    if (String(input) === SITE_CHECK_URL) {
      return new Response(null, { status: 401 });
    }
    if (String(input) === CLOUD_ID_URL) {
      return Response.json({ cloudId: CLOUD_ID });
    }
    throw new TypeError("fetch failed");
  });

  expect(acceptance).toEqual({ status: "unreachable" });
});
