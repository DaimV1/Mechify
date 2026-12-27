// Legacy links use one unit for both readings. Mixed-unit inputs have up to
// six decimals. Compare integer millionths using 1 µin = 127/5000 µm exactly.
function scaled(value: number, unit: string) {
  const digits = Math.round(value * 1e6);
  if (!Number.isSafeInteger(digits) || digits / 1e6 !== value) return null;
  return BigInt(digits) * (unit === "um" ? 5000n : 127n);
}

export function roughness(
  param: string,
  unit: string,
  limit: number,
  measured: number | null,
  measuredUnit = unit,
) {
  if (
    (param !== "Ra" && param !== "Rz") ||
    (unit !== "um" && unit !== "uin") ||
    (measuredUnit !== "um" && measuredUnit !== "uin") ||
    !Number.isFinite(limit) ||
    limit <= 0 ||
    (measured !== null && (!Number.isFinite(measured) || measured < 0))
  )
    return null;
  const convert = (v: number, from: string) => (from === "um" ? v / 0.0254 : v * 0.0254);
  const convertedLimit = convert(limit, unit);
  const convertedMeasurement = measured === null ? null : convert(measured, measuredUnit);
  if (
    !Number.isFinite(convertedLimit) ||
    convertedLimit === 0 ||
    (convertedMeasurement !== null &&
      (!Number.isFinite(convertedMeasurement) || (convertedMeasurement === 0 && measured !== 0)))
  )
    return null;
  let above = measured === null ? null : measured > limit;
  if (measured !== null && unit !== measuredUnit) {
    const high = scaled(limit, unit);
    const reading = scaled(measured, measuredUnit);
    if (high === null || reading === null) return null;
    above = reading > high;
  }
  return {
    convertedLimit,
    convertedMeasurement,
    above,
  };
}

export function roughnessInput(raw: string) {
  const n = raw.trim().replace(",", ".");
  return /^(?:\d{1,7}(?:\.\d{0,6})?|\.\d{1,6})$/.test(n) ? Number(n) : NaN;
}
