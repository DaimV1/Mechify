import { createHash, randomUUID } from "node:crypto";

const MAX_BYTES = 18_000;
const LIMIT_WINDOW = 600_000;

function json(status, data, headers = {}) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

async function smallJson(request) {
  if (Number(request.headers.get("content-length")) > MAX_BYTES || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let body = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export function createSupportHandler({ save, isTool }) {
  // Best-effort per-instance spam throttle. No IP addresses are stored with submissions.
  const requests = new Map();
  const salt = randomUUID();
  return async function handle(request) {
    if (request.method !== "POST") return json(405, { ok: false }, { Allow: "POST" });
    if (request.headers.get("origin") !== new URL(request.url).origin)
      return json(403, { ok: false });
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
      return json(415, { ok: false });
    }
    const input = await smallJson(request);
    if (
      !input ||
      input.website !== "" ||
      typeof input.name !== "string" ||
      typeof input.description !== "string" ||
      (input.tool !== null && (typeof input.tool !== "string" || !isTool(input.tool)))
    ) {
      return json(400, { ok: false });
    }
    const name = input.name.trim();
    const description = input.description.trim();
    if (name.length > 100 || description.length < 5 || description.length > 4000) {
      return json(400, { ok: false });
    }
    const now = Date.now();
    const ip = request.headers.get("x-vercel-forwarded-for");
    if (ip) {
      const key = createHash("sha256")
        .update(salt + ip)
        .digest("base64url");
      const previous = requests.get(key);
      if (previous && previous.until > now) {
        if (previous.count >= 5) return json(429, { ok: false }, { "Retry-After": "600" });
        previous.count += 1;
      } else {
        if (requests.size >= 1000) requests.delete(requests.keys().next().value);
        requests.set(key, { count: 1, until: now + LIMIT_WINDOW });
      }
    }
    const id = randomUUID();
    const receivedAt = new Date(now).toISOString();
    try {
      await save(`support/${receivedAt.slice(0, 10)}/${id}.json`, {
        id,
        receivedAt,
        name,
        description,
        tool: input.tool,
      });
    } catch {
      return json(503, { ok: false });
    }
    return json(201, { ok: true });
  };
}
