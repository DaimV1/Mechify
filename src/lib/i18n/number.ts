/**
 * Adapt a legacy Dutch numeric formatter without parsing rounded output back
 * to a float. Pass only formatters returning a single number (optionally signed).
 * A narrow space makes thousands unambiguous in English copies and diagrams.
 */
export function numberFor<Args extends unknown[]>(
  locale: "nl" | "en",
  formatNl: (...args: Args) => string,
  ...args: Args
): string {
  const value = formatNl(...args);
  return locale === "nl" ? value : value.replaceAll(".", "\u202f").replace(",", ".");
}
