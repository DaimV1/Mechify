import { Link } from "react-router-dom";
import { lookupKeyway } from "@/lib/calculators/keyway";
import { useLocale } from "@/lib/i18n/locale-context";
import { Note, parseWholeMm } from "./calc-ui";

export function ShaftKeywayLink({ diameter }: { diameter: string }) {
  const { locale } = useLocale();
  // Accept zero decimal places (e.g. 22,00) without rounding across a key size boundary.
  const parsed = parseWholeMm(
    diameter
      .trim()
      .replace(/^\+/, "")
      .replace(/[.,]0*$/, ""),
  );
  if (parsed.status !== "ok" || !lookupKeyway(parsed.mm)) return null;

  return (
    <div className="mt-4">
      <Link
        className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-accent"
        to={`/tools/keyways?d=${parsed.mm}`}
      >
        {locale === "en"
          ? `Look up keyway dimensions for a Ø${parsed.mm} mm solid shaft →`
          : `Zoek spiebaanmaten voor een massieve as van Ø${parsed.mm} mm op →`}
      </Link>
      <Note>
        {locale === "en"
          ? "Dimensions only. Check the strength of the reduced shaft section and stress concentrations at the keyway separately."
          : "Alleen maatvoering. Controleer de sterkte van de verzwakte asdoorsnede en de spanningsconcentraties bij de spiebaan apart."}
      </Note>
    </div>
  );
}
