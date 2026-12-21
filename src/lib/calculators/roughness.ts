// Inputs share the same parameter and unit. Never compare rounded conversions.
export function roughness(param: string, unit: string, limit: number, measured: number | null) {
  if (
    (param !== "Ra" && param !== "Rz") ||
    (unit !== "um" && unit !== "uin") ||
    !Number.isFinite(limit) ||
    limit <= 0 ||
    (measured !== null && (!Number.isFinite(measured) || measured < 0))
  )
    return null;
  const convert = (v: number) => (unit === "um" ? v / 0.0254 : v * 0.0254);
  const convertedLimit = convert(limit);
  const convertedMeasurement = measured === null ? null : convert(measured);
  if (
    !Number.isFinite(convertedLimit) ||
    convertedLimit === 0 ||
    (convertedMeasurement !== null &&
      (!Number.isFinite(convertedMeasurement) || (convertedMeasurement === 0 && measured !== 0)))
  )
    return null;
  return {
    convertedLimit,
    convertedMeasurement,
    above: measured === null ? null : measured > limit,
  };
}

export function roughnessInput(raw: string) {
  const n = raw.trim().replace(",", ".");
  return /^(?:\d{1,7}(?:\.\d{0,6})?|\.\d{1,6})$/.test(n) ? Number(n) : NaN;
}
