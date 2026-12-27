import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { assemblyHead, assemblySizes, assemblySources } from "@/lib/calculators/assembly";
import { useLocale } from "@/lib/i18n/locale-context";
import "./workshop-lookup.css";

export function WorkshopAssembly({ favorite = false }: { favorite?: boolean }) {
  const { locale } = useLocale();
  const t = (nl: string, en: string) => (locale === "nl" ? nl : en);
  const [params, setSearch] = useSearchParams();
  const [search, setSelection] = useState(params);
  const standard = search.get("boltStandard") ?? "4762";
  const size = search.get("boltSize") ?? "8";
  const head = assemblyHead(standard, size);
  const socket = standard === "4762";
  const validStandard = socket || standard === "4017";
  const validSize = assemblySizes.some(({ d }) => String(d) === size);
  function update(key: string, value: string) {
    const next = new URLSearchParams(search);
    next.set("mode", "assembly");
    if (favorite) next.set("view", "favorites");
    next.set(key, value);
    setSelection(next);
    setSearch(next, { replace: true, preventScrollReset: true });
  }
  return (
    <div className="workshop-lookup workshop-lookup--compact">
      <div className="workshop-lookup__panel">
        <div className="workshop-check-inputs">
          <div className="workshop-lookup__field">
            <label htmlFor="bolt-standard">{t("Boutnorm", "Bolt standard")}</label>
            <select
              id="bolt-standard"
              value={validStandard ? standard : ""}
              aria-invalid={!validStandard}
              onChange={(event) => update("boltStandard", event.target.value)}
            >
              {!validStandard && (
                <option disabled value="">
                  —
                </option>
              )}
              <option value="4762">ISO 4762</option>
              <option value="4017">ISO 4017</option>
            </select>
          </div>
          <div className="workshop-lookup__field">
            <label htmlFor="bolt-size">{t("Draadmaat", "Thread size")}</label>
            <select
              id="bolt-size"
              value={validSize ? size : ""}
              aria-invalid={!validSize}
              onChange={(event) => update("boltSize", event.target.value)}
            >
              {!validSize && (
                <option disabled value="">
                  —
                </option>
              )}
              {assemblySizes.map(({ d }) => (
                <option key={d} value={d}>
                  M{d}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div role="status" aria-atomic="true">
          {head ? (
            <>
              <dl>
                <div>
                  <dt>
                    {socket
                      ? t("Inbussleutel of bit", "Hex key or bit")
                      : t("Steeksleutel of dop", "Spanner or socket")}
                  </dt>
                  <dd>
                    {head.tool} <small>mm</small>
                  </dd>
                </div>
                {head.diameter !== null && (
                  <div>
                    <dt>{t("Kop-Ø max.", "Max. head Ø")}</dt>
                    <dd>
                      {head.diameter.toLocaleString(locale)} <small>mm</small>
                    </dd>
                  </div>
                )}
                <div>
                  <dt>{t("Kophoogte k max.", "Max. head height k")}</dt>
                  <dd>
                    {head.height.toLocaleString(locale)} <small>mm</small>
                  </dd>
                </div>
              </dl>
              <p>
                {socket
                  ? t(
                      "Gladde cilinderkop, staal 8.8 VZD. Een gekartelde kop kan breder zijn.",
                      "Smooth socket head, steel 8.8 VZD. A knurled head can be wider.",
                    )
                  : t(
                      "Zeskantkop, alleen productklasse A. Controleer de maat over de hoeken apart.",
                      "Hex head, product grade A only. Check width across corners separately.",
                    )}
              </p>
              <p>
                {t(
                  "Bepaal verzinking en gereedschapsruimte apart.",
                  "Determine recess and tool clearance separately.",
                )}
              </p>
              <a
                href={socket ? assemblySources["4762"] : assemblySources["4017"]}
                target="_blank"
                rel="noopener noreferrer"
              >
                {socket
                  ? "Böllhoff · ISO 4762"
                  : "ISO 4017:2022 · " + t("tabellen 1–2", "tables 1–2")}{" "}
                (PDF)
              </a>
            </>
          ) : (
            <p className="workshop-lookup__error">
              {t("Kies een boutnorm en maat uit de lijst.", "Choose a listed standard and size.")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
