import { MacroDownloads } from "@/components/toolkit/macros-content";
import { tx, useLocale } from "@/lib/i18n/locale";

export function MacrosCalc() {
  const { locale } = useLocale();
  return (
    <>
      <h2 className="mt-4">{tx(locale, "Macro’s zoeken", "Find macros")}</h2>
      <MacroDownloads />
    </>
  );
}
