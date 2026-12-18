import test from "node:test";
import assert from "node:assert/strict";
import { createSupportHandler } from "../server/support-intake.js";

const origin = "https://www.mechify.nl";
const payload = {
  name: "",
  description: "De eenheid ontbreekt.",
  tool: "fit-tolerances",
  website: "",
};
function req(body: unknown, headers: HeadersInit = {}) {
  return new Request(origin + "/api/support", {
    method: "POST",
    headers: { origin, "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

test("support records only the feedback, metadata and known tool", async () => {
  const saved: { pathname: string; data: Record<string, unknown> }[] = [];
  const handle = createSupportHandler({
    isTool: (id: string) => id === "fit-tolerances",
    save: async (pathname: string, data: Record<string, unknown>) => {
      saved.push({ pathname, data });
    },
  });
  const result = await handle(req({ ...payload, calculationValues: [99] }));
  assert.equal(result.status, 201);
  assert.deepEqual(await result.json(), { ok: true });
  assert.equal(saved[0]?.data.tool, "fit-tolerances");
  assert.equal(saved[0]?.data.name, "");
  assert.equal(saved[0]?.data.description, payload.description);
  assert.deepEqual(Object.keys(saved[0]?.data).sort(), [
    "description",
    "id",
    "name",
    "receivedAt",
    "tool",
  ]);
  assert.match(saved[0]?.pathname, /^support\/\d{4}-\d{2}-\d{2}\/[a-f0-9-]+\.json$/);
});

test("support rejects unsupported requests and fails closed if private storage fails", async () => {
  let calls = 0;
  const handle = createSupportHandler({
    isTool: () => false,
    save: async () => {
      calls++;
      throw new Error("unavailable");
    },
  });
  assert.equal((await handle(new Request(origin + "/api/support"))).status, 405);
  assert.equal((await handle(req(payload, { origin: "https://elsewhere.test" }))).status, 403);
  assert.equal((await handle(req(payload))).status, 400);
  assert.equal((await handle(req({ ...payload, tool: null, website: "spam" }))).status, 400);
  assert.equal(
    (await handle(req({ ...payload, description: "x".repeat(20000), tool: null }))).status,
    400,
  );
  assert.equal(calls, 0);
  assert.equal((await handle(req({ ...payload, tool: null }))).status, 503);
  assert.equal(calls, 1);
});
