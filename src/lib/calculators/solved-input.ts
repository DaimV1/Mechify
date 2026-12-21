/** Use a reversible decimal, keeping a previous value if only inverse-solve noise changed it. */
export function solvedInput(result: number, previous: string | null, locale: "nl" | "en") {
  const prior = previous?.trim() ? Number(previous.replace(",", ".")) : NaN;
  const n = Math.abs(prior - result) <= 4 * Number.EPSILON * Math.abs(result) ? prior : result;
  return n.toLocaleString(locale === "nl" ? "nl-NL" : "en-GB", {
    useGrouping: false,
    maximumSignificantDigits: 21,
  });
}
