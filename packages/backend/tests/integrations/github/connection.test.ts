import { expect, test } from "vitest";
import { checkConnection } from "../../../src/integrations/github/connection.ts";
import type { GhTokenReading } from "../../../src/integrations/github/token.ts";

async function readFoundToken(): Promise<GhTokenReading> {
  return { status: "found", token: "gho_token" };
}

function answerWithStatus(status: number): typeof fetch {
  return async () => new Response(null, { status });
}

test("checkConnection asks GitHub who the token of gh belongs to", async () => {
  const requests: Request[] = [];

  const connection = await checkConnection(readFoundToken, async (input, init) => {
    requests.push(new Request(input, init));
    return Response.json({ login: "ada", id: 12 });
  });

  expect(requests).toHaveLength(1);
  expect(requests[0]?.url).toBe("https://api.github.com/user");
  expect(requests[0]?.headers.get("authorization")).toBe("Bearer gho_token");
  expect(connection).toEqual({ status: "connected", host: "github.com", login: "ada" });
});

test.each(["cliMissing", "signedOut"] as const)(
  "checkConnection asks GitHub nothing when gh is %s",
  async (status) => {
    const connection = await checkConnection(
      async () => ({ status }),
      async () => {
        throw new Error("GitHub was asked");
      },
    );

    expect(connection).toEqual({ status });
  },
);

test("checkConnection tells the failure of its request", async () => {
  expect(await checkConnection(readFoundToken, answerWithStatus(401))).toEqual({
    status: "refused",
  });
});
