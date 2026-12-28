import { THREAD_CATALOG } from "./calculators/thread-id.ts";
import { threads } from "./calculators/design-tools.ts";
import { bandIndex, computeFit, HOLE_FIELDS, SHAFT_FIELDS } from "./calculators/iso286.ts";
import { THREAD_SIZES } from "./calculators/fasteners.ts";

type Fields = Record<string, string>;
type TaskMatch = {
  workshop?: { id: "roughness" | "threads" | "thread-id" | "fits"; fields: Fields };
  toolkit: Record<string, Fields>;
};

// Keep class case intact until an exact ISO field has been resolved.
export function recognizeTask(query: string): TaskMatch | null {
  const term = query.trim();
  if (HOLE_FIELDS.includes(term) || SHAFT_FIELDS.includes(term)) {
    return {
      workshop: {
        id: "fits",
        fields: {
          fitD: "",
          fitClass: term,
          fitSide: HOLE_FIELDS.includes(term) ? "hole" : "shaft",
          fit: "",
        },
      },
      toolkit: { measurement: { mode: term, d: "" } },
    };
  }
  const surface = /^r([az])\s*(\d{1,7}(?:[.,]\d{1,6})?)\s*(?:[µμu]m)?$/i.exec(term);
  if (surface) {
    const limit = surface[2].replace(",", ".");
    if (Number(limit) <= 0) return { toolkit: {} };
    const param = "R" + surface[1].toLowerCase();
    return {
      workshop: { id: "roughness", fields: { surface: param, limit, measured: "" } },
      toolkit: { roughness: { param, limit } },
    };
  }
  const thread = /^m\s*(\d+)$/i.exec(term)?.[1];
  if (thread) {
    const m = "M" + thread;
    const toolkit: TaskMatch["toolkit"] = {};
    if (THREAD_SIZES.some((size) => size === m)) {
      toolkit.fasteners = { m };
      toolkit["bolted-joint"] = { m };
    }
    if (!threads.some(([d]) => String(d) === thread)) return { toolkit };
    return {
      workshop: { id: "threads", fields: { thread, tapRef: "" } },
      toolkit: { threads: { thread }, "bolt-length": { thread }, ...toolkit },
    };
  }
  const fitMatch =
    /^[øØ]?\s*(\d{1,4}(?:[.,]\d{1,6})?)\s*(?:mm)?\s*([A-Za-z]+\d{1,2})(?:\s*\/\s*([a-z]+\d{1,2}))?$/.exec(
      term,
    );
  if (fitMatch) {
    const d = fitMatch[1].replace(",", ".");
    const fitClass = fitMatch[2];
    const side = HOLE_FIELDS.includes(fitClass)
      ? "hole"
      : SHAFT_FIELDS.includes(fitClass)
        ? "shaft"
        : "";
    const fit = fitMatch[3] ? fitClass + "/" + fitMatch[3] : "";
    if (!side || bandIndex(Number(d)) < 0 || (fit && !computeFit(Number(d), fit)))
      return { toolkit: {} };
    const toolkit: TaskMatch["toolkit"] = { measurement: { mode: fit || fitClass, d } };
    if (fit) toolkit["fit-tolerances"] = { fit, d };
    return {
      workshop: { id: "fits", fields: { fitD: d, fitClass, fitSide: fit ? "pair" : side, fit } },
      toolkit,
    };
  }
  const pipe = /^([gr])\s*(\d(?:\s*\/\s*\d)?)$/i.exec(term);
  const metric = /^m\s*(\d{1,2})\s*[x×]\s*(\d(?:[.,]\d{1,3})?)$/i.exec(term);
  if (pipe || metric) {
    const row = THREAD_CATALOG.find((item) =>
      pipe
        ? item.name === pipe[1].toUpperCase() + " " + pipe[2].replace(/\s/g, "")
        : metric && item.name === "M" + metric[1] + " × " + Number(metric[2].replace(",", ".")),
    );
    if (!row) return { toolkit: {} };
    const toolkit: TaskMatch["toolkit"] = {
      "thread-id": {
        od: String(row.od),
        pitch: String(row.tpi ?? row.pitch),
        unit: row.tpi ? "tpi" : "mm",
        shape: row.shape,
      },
    };
    const thread = String(row.od);
    if (row.family === "coarse") toolkit.threads = { thread };
    return {
      workshop: metric
        ? { id: "threads", fields: { thread, tapRef: row.name } }
        : { id: "thread-id", fields: { size: row.name } },
      toolkit,
    };
  }
  if (/^\.?st(?:e)?p$/i.test(term))
    return { toolkit: { "cad-resources": { q: "STEP" }, macros: { q: "STEP" } } };
  if (/^din\s*47[12]$/i.test(term))
    return { toolkit: { "seeger-grooves": { kind: term.endsWith("1") ? "as" : "boring" } } };
  if (/^(?:zekerring|borgring|seegerring|circlip)$/i.test(term))
    return { toolkit: { "seeger-grooves": {} } };
  return null;
}
