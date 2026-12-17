import { CalcEyebrow, CalcPanel, Note } from "@/components/calculators/calc-ui";
import { tx, useLocale } from "@/lib/i18n/locale";

export function CadResourcesCalc() {
  const { locale } = useLocale();
  return (
    <CalcPanel>
      <CalcEyebrow>{tx(locale, "Externe bronnen", "External resources")}</CalcEyebrow>
      <Note>
        {tx(
          locale,
          "Zoek op onderdeel, CAD-pakket of bestandstype. De codes NL en EN geven de taal van de bestemming aan. Beschikbare formaten verschillen per artikel en versie. Controleer maatvoering, eenheden en licentie vóór gebruik.",
          "Search by component, CAD package or file type. NL and EN indicate the destination language. Available formats vary by item and version. Check dimensions, units and licensing before use.",
        )}
      </Note>
    </CalcPanel>
  );
}
