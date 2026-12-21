/**
 * Rolling bearing life rating per ISO 281 — L10/L10h basic rating life,
 * the adjusted (reliability-modified) life, and a static safety factor.
 *
 * Scope, per the audit's "Minimum useful scope" for this module: basic
 * dynamic rating life and separate static load ratio. This is NOT a full bearing selection —
 * it takes the dynamic/static load ratings C/C0 as given (from the
 * manufacturer's catalogue for the bearing already chosen) and the
 * equivalent dynamic/static loads P/P0 as given (computed elsewhere from
 * the actual radial/axial load split and the bearing's own X/Y factors,
 * which vary by bearing type and load ratio and are not modelled here).
 * Lubrication/contamination life modifiers (ISO 281's a_ISO factor) are
 * also not included — only the classic L10 dynamic life and the a1
 * reliability modifier.
 */

export type BearingLoadType = "ball" | "roller";

export const BEARING_LOAD_TYPES: { id: BearingLoadType; label: string; labelEn: string }[] = [
  { id: "ball", label: "Kogellager (p = 3)", labelEn: "Ball bearing (p = 3)" },
  { id: "roller", label: "Rollager (p = 10/3)", labelEn: "Roller bearing (p = 10/3)" },
];

/** Life exponent p in L10 = (C/P)^p — 3 for ball bearings, 10/3 for roller bearings (ISO 281). */
export function lifeExponent(type: BearingLoadType): number {
  return type === "ball" ? 3 : 10 / 3;
}

/** SKF Rolling bearings 17000/1 EN, B.3, p. 90, Table 3. */
export const RELIABILITY_LEVELS: { id: string; reliability: number; a1: number }[] = [
  { id: "90", reliability: 90, a1: 1 },
  { id: "95", reliability: 95, a1: 0.64 },
  { id: "96", reliability: 96, a1: 0.55 },
  { id: "97", reliability: 97, a1: 0.47 },
  { id: "98", reliability: 98, a1: 0.37 },
  { id: "99", reliability: 99, a1: 0.25 },
];

export function a1For(reliabilityId: string): number | null {
  return RELIABILITY_LEVELS.find((r) => r.id === reliabilityId)?.a1 ?? null;
}

/** L10 basic rating life in millions of revolutions. C and P in the same unit (kN or N). */
export function l10Millions(C: number, P: number, type: BearingLoadType): number | null {
  if (!(C > 0) || !(P > 0)) return null;
  const life = Math.pow(C / P, lifeExponent(type));
  return Number.isFinite(life) && life > 0 ? life : null;
}

/** L10h basic rating life in operating hours, at constant speed n (rpm). */
export function l10Hours(l10M: number, rpm: number): number | null {
  if (!(l10M >= 0) || !(rpm > 0)) return null;
  const hours = (l10M * 1e6) / (60 * rpm);
  return Number.isFinite(hours) && hours > 0 ? hours : null;
}

/** Reliability-only estimate in the same unit as l10 (millions of revolutions, or hours). */
export function adjustedLife(l10: number, a1: number): number {
  return l10 * a1;
}

/** Static safety factor S0 = C0 / P0 — no time dimension, just a load margin against permanent deformation at the most stressed contact. */
export function staticSafetyFactor(C0: number, P0: number): number | null {
  if (!(C0 > 0) || !(P0 > 0)) return null;
  const safety = C0 / P0;
  return Number.isFinite(safety) && safety > 0 ? safety : null;
}

export function fmtBearingLife(n: number, digits = 2): string {
  if (n > 0 && n < 0.01) return n.toExponential(3).replace(".", ",");
  return n.toLocaleString("nl-NL", { maximumFractionDigits: digits });
}
