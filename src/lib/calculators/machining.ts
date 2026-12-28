const positive = (...values: number[]) => values.every((v) => Number.isFinite(v) && v > 0);

// D in mm, cutting speed in m/min. Feed per tooth (effective teeth z)
// becomes feed per revolution. Use z = 1 for an input already in mm/rev.
export function machining(
  d: number,
  speed: number,
  speedIsRpm: boolean,
  feed: number | null,
  feedIsRate: boolean,
  z = 1,
) {
  if (!positive(d, speed, z) || !Number.isSafeInteger(z)) return null;
  const metres = (Math.PI * d) / 1000;
  const rpm = speedIsRpm ? speed : speed / metres;
  const vc = speedIsRpm ? rpm * metres : speed;
  if (!positive(rpm, vc)) return null;
  if (feed === null) return { rpm, vc, rate: null, step: null };
  const rate = feedIsRate ? feed : feed * z * rpm;
  const step = feedIsRate ? rate / (z * rpm) : feed;
  return positive(step, rate) ? { rpm, vc, rate, step } : null;
}

// Positive angles run counterclockwise from +X. The chord joins adjacent centres.
export function boltCircle(
  count: number,
  size: number,
  byChord: boolean,
  start: number,
  x: number,
  y: number,
) {
  if (
    !Number.isInteger(count) ||
    count < 2 ||
    count > 360 ||
    !positive(size) ||
    ![start, x, y].every(Number.isFinite) ||
    Math.abs(start) > 360
  )
    return null;
  const factor = Math.sin(Math.PI / count);
  const pcd = byChord ? size / factor : size;
  const chord = byChord ? size : pcd * factor;
  if (!positive(pcd, chord)) return null;
  const pitch = 360 / count;
  const points = Array.from({ length: count }, (_, i) => {
    const raw = (start + (i * 360) / count) % 360;
    const angle = raw < 0 ? 360 + raw : raw || 0;
    const rad = (angle * Math.PI) / 180;
    // Exact quadrants avoid residuals on centre lines.
    const u = (angle - 90) % 180 === 0 ? 0 : Math.cos(rad);
    const v = angle % 180 === 0 ? 0 : Math.sin(rad);
    return { angle, x: x + (pcd / 2) * u, y: y + (pcd / 2) * v };
  });
  return points.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
    ? { pitch, pcd, chord, points }
    : null;
}

// Right circular cone or frustum. Supply either three dimensions, or the
// half-angle to the axis and two dimensions. Length is axial, not slant.
export function taper(
  large: number | null,
  small: number | null,
  length: number | null,
  half: number | null,
) {
  if ([large, small, length, half].filter((v) => v === null).length !== 1) return null;
  if (half !== null && (!positive(half) || half >= 90)) return null;
  const slope =
    half === null ? (large! - small!) / (2 * length!) : Math.tan((half * Math.PI) / 180);
  const D = large ?? small! + 2 * length! * slope;
  // Subtraction at the cone apex may leave a few floating-point units either side of zero.
  const rawSmall = small ?? large! - 2 * length! * slope;
  const d = small === null && Math.abs(rawSmall) <= 4 * Number.EPSILON * D ? 0 : rawSmall;
  const L = length ?? (large! - small!) / (2 * slope);
  const angle = half ?? (Math.atan(slope) * 180) / Math.PI;
  const ratio = 0.5 / slope;
  if (!positive(D, L, ratio, angle) || !Number.isFinite(d) || d < 0 || D <= d || angle >= 90)
    return null;
  return { large: D, small: d, length: L, half: angle, full: 2 * angle, ratio };
}
