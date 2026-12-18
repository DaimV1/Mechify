import { put } from "@vercel/blob";
import { TOOLS } from "../src/lib/tools.ts";
import { createSupportHandler } from "../server/support-intake.js";

const ids = new Set(TOOLS.map(({ id }) => id));
const handle = createSupportHandler({
  isTool: (id) => ids.has(id),
  save: async (pathname, data) => {
    await put(pathname, JSON.stringify(data), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
    });
  },
});

export default { fetch: handle };
