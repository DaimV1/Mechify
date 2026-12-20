import { countersink, threads } from "./design-tools.ts";

export type Head =
  | { kind: "plain" }
  | { kind: "cone"; diameter: number; angle: number }
  | { kind: "pocket"; diameter: number; height: number; radial: number; setback: number };

export type BoltStack = {
  thread: number;
  thickness: number;
  head: Head;
  joint:
    | { kind: "nut"; nut: number; washers: number; projection: number }
    | { kind: "blind"; engagement: number; usable: number };
  length?: number;
};

const positive = (v: number) => Number.isFinite(v) && v > 0;
const allowance = (v: number) => Number.isFinite(v) && v >= 0;

// Nominal geometry (mm). The blind-hole limit already excludes bottom clearance and runout.
export function boltLength({ thread, thickness, head, joint, length }: BoltStack) {
  const row = threads.find(([d]) => d === thread);
  if (!row || !positive(thickness) || (length !== undefined && !positive(length))) return null;
  const [, pitch, , hole] = row;
  let depth = 0,
    diameter = 0;
  if (head.kind !== "plain") {
    if (!positive(head.diameter) || head.diameter <= hole) return null;
    if (head.kind === "cone") {
      const cone = countersink(hole, head.diameter, head.angle);
      if (cone === null) return null;
      depth = cone;
      diameter = head.diameter;
    } else {
      if (!positive(head.height) || !positive(head.radial) || !allowance(head.setback)) return null;
      depth = head.height + head.setback;
      diameter = head.diameter + 2 * head.radial;
    }
    if (!positive(depth) || depth >= thickness - 1e-10 || !positive(diameter)) return null;
  }
  // Flush conical screws include the head in L. A pocket lowers the under-head datum.
  const grip = thickness - (head.kind === "pocket" ? depth : 0);
  let base = grip,
    target: number;
  if (joint.kind === "nut") {
    if (!positive(joint.nut) || !allowance(joint.washers) || !allowance(joint.projection))
      return null;
    base += joint.nut + joint.washers;
    target = joint.projection;
  } else {
    if (!positive(joint.engagement) || !positive(joint.usable)) return null;
    target = joint.engagement;
  }
  const min = base + target;
  const max = joint.kind === "blind" ? base + joint.usable : null;
  if (!positive(min) || (max !== null && !positive(max))) return null;
  const selected = length ?? min;
  const reach = selected - base;
  const status =
    max !== null && min > max + 1e-10
      ? "impossible"
      : selected < min - 1e-10
        ? "short"
        : max !== null && selected > max + 1e-10
          ? "deep"
          : "within";
  return { pitch, hole, depth, diameter, grip, min, max, reach, status } as const;
}
