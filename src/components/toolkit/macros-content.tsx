import { useEffect, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { matchesCad } from "@/lib/cad-search";
import { CadFilter } from "./cad-filter";
import { additionalMacros } from "@/lib/additional-macros";
import { Download } from "lucide-react";
import { CopyResult } from "@/components/toolkit/calc-ui";
import { tx, useLocale, type Locale } from "@/lib/i18n/locale";
import macroManifest from "../../../public/macros/manifest.json";

import swExportStep from "../../../public/macros/solidworks-export-step.bas?raw";
import swBatchPdf from "../../../public/macros/solidworks-batch-pdf.bas?raw";
import swShowProperties from "../../../public/macros/solidworks-show-properties.bas?raw";
import swSaveAll from "../../../public/macros/solidworks-save-all.bas?raw";
import swFlatPatternDxf from "../../../public/macros/solidworks-flat-pattern-dxf.bas?raw";
import invExportStep from "../../../public/macros/inventor-export-step.bas?raw";
import invSaveAll from "../../../public/macros/inventor-save-all.bas?raw";
import invShowIproperties from "../../../public/macros/inventor-show-iproperties.bas?raw";
import invBatchPdf from "../../../public/macros/inventor-batch-pdf.bas?raw";
import invFlatPatternDxf from "../../../public/macros/inventor-flat-pattern-dxf.bas?raw";

function groups(locale: Locale) {
  return [
    {
      title: "SolidWorks 2024",
      install: tx(
        locale,
        "Installeren: Tools > Macro > New, plak de code in de module — of importeer het .bas-bestand direct via de VBA-editor (File > Import File).",
        "Install: Tools > Macro > New, paste the code into the module — or import the .bas file directly via the VBA editor (File > Import File).",
      ),
      macros: [
        {
          file: "/macros/solidworks-export-step.bas",
          code: swExportStep,
          name: tx(locale, "Exporteer naar STEP", "Export to STEP"),
          note: tx(
            locale,
            "Slaat het actieve part of assembly op als .step, naast het bestaande bestand.",
            "Saves the active part or assembly as .step, next to the existing file.",
          ),
        },
        {
          file: "/macros/solidworks-batch-pdf.bas",
          code: swBatchPdf,
          name: tx(locale, "Batch-export tekeningen naar PDF", "Batch-export drawings to PDF"),
          note: tx(
            locale,
            "Exporteert opgeslagen open tekeningen. Bestaande en dubbele PDF-doelen worden overgeslagen.",
            "Exports open saved drawings. Existing and duplicate PDF targets are skipped.",
          ),
        },
        {
          file: "/macros/solidworks-show-properties.bas",
          code: swShowProperties,
          name: tx(locale, "Toon custom properties", "Show custom properties"),
          note: tx(
            locale,
            "Leest de configuratie-onafhankelijke custom properties van het actieve document. Alleen-lezen.",
            "Reads the configuration-independent custom properties of the active document. Read-only.",
          ),
        },
        {
          file: "/macros/solidworks-save-all.bas",
          code: swSaveAll,
          name: tx(locale, "Sla alles op", "Save all"),
          note: tx(
            locale,
            "Slaat gewijzigde documenten met een bestandspad op. Dit wijzigt de originele bestanden.",
            "Saves changed documents with a file path. This modifies the original files.",
          ),
        },
        {
          file: "/macros/solidworks-flat-pattern-dxf.bas",
          code: swFlatPatternDxf,
          name: tx(locale, "Exporteer vlak patroon naar DXF", "Export flat pattern to DXF"),
          note: tx(
            locale,
            "Slaat het vlakke patroon van een plaatwerk-part op als .dxf.",
            "Saves a sheet metal part's flat pattern as .dxf.",
          ),
        },
      ],
    },
    {
      title: "Inventor 2024",
      install: tx(
        locale,
        "Installeren: Alt+F11 (VBA-editor) > Insert > Module, plak de code.",
        "Install: Alt+F11 (VBA editor) > Insert > Module, paste the code.",
      ),
      macros: [
        {
          file: "/macros/inventor-export-step.bas",
          code: invExportStep,
          name: tx(locale, "Exporteer naar STEP", "Export to STEP"),
          note: tx(
            locale,
            "Slaat het actieve part of assembly op als .stp, naast het bestaande bestand.",
            "Saves the active part or assembly as .stp, next to the existing file.",
          ),
        },
        {
          file: "/macros/inventor-save-all.bas",
          code: invSaveAll,
          name: tx(locale, "Sla alles op", "Save all"),
          note: tx(
            locale,
            "Slaat gewijzigde documenten met een bestandspad op. Dit wijzigt de originele bestanden.",
            "Saves changed documents with a file path. This modifies the original files.",
          ),
        },
        {
          file: "/macros/inventor-show-iproperties.bas",
          code: invShowIproperties,
          name: tx(locale, "Toon iProperties", "Show iProperties"),
          note: tx(
            locale,
            "Leest titel, auteur, onderwerp en trefwoorden uit het actieve document. Alleen-lezen.",
            "Reads title, author, subject and keywords from the active document. Read-only.",
          ),
        },
        {
          file: "/macros/inventor-batch-pdf.bas",
          code: invBatchPdf,
          name: tx(locale, "Batch-export tekeningen naar PDF", "Batch-export drawings to PDF"),
          note: tx(
            locale,
            "Exporteert opgeslagen open tekeningen. Bestaande en dubbele PDF-doelen worden overgeslagen.",
            "Exports open saved drawings. Existing and duplicate PDF targets are skipped.",
          ),
        },
        {
          file: "/macros/inventor-flat-pattern-dxf.bas",
          code: invFlatPatternDxf,
          name: tx(locale, "Exporteer vlak patroon naar DXF", "Export flat pattern to DXF"),
          note: tx(
            locale,
            "Slaat het vlakke patroon van een plaatwerk-part op als .dxf.",
            "Saves a sheet metal part's flat pattern as .dxf.",
          ),
        },
      ],
    },
  ];
}

function MacroChecksum({ hash }: { hash: string }) {
  return (
    <p className="mono muted text-sm break-all">
      SHA-256: <code>{hash}</code>
    </p>
  );
}

function MacroValidation({ file, locale }: { file: string; locale: Locale }) {
  const entry = macroManifest.macros.find((item) => `/macros/${item.file}` === file);
  if (!entry) return null;
  return (
    <div className="mt-4 rounded-lg border border-line bg-panel p-4" data-testid="macro-validation">
      <p>
        <strong>{tx(locale, "Validatiestatus:", "Validation status:")}</strong>{" "}
        {tx(locale, "broncode statisch beoordeeld", "source statically reviewed")}
      </p>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt>{tx(locale, "Doelomgeving", "Target environment")}</dt>
          <dd>
            {entry.software} {entry.targetVersion}
          </dd>
        </div>
        <div>
          <dt>{tx(locale, "Bronreview", "Source review")}</dt>
          <dd>{entry.reviewedOn}</dd>
        </div>
        <div>
          <dt>{tx(locale, "Volgende review uiterlijk", "Next review due")}</dt>
          <dd>{entry.nextReviewDue}</dd>
        </div>
        <div>
          <dt>{tx(locale, "Uitgevoerd in CAD", "Executed in CAD")}</dt>
          <dd>{entry.runtimeTested ? tx(locale, "Ja", "Yes") : tx(locale, "Nee", "No")}</dd>
        </div>
      </dl>
      <p className="text-sm text-muted">{entry.limitations[locale]}</p>
      <p className="text-sm">
        <a href={entry.source.url} target="_blank" rel="noopener noreferrer">
          {entry.source.label} ↗
        </a>
      </p>
    </div>
  );
}

export function MacroDownloads() {
  const { locale } = useLocale();
  const [search] = useSearchParams();
  const { hash } = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState(search.get("q") ?? "");
  const [host, setHost] = useState(search.get("cad") ?? "");
  const [task, setTask] = useState(search.get("task") ?? "");
  const [version, setVersion] = useState(search.get("version") ?? "");
  const tr = (nl: string, en: string) => tx(locale, nl, en);
  const versions = [...new Set(macroManifest.macros.map((m) => m.targetVersion))];
  const tasks = {
    step: tr("STEP exporteren", "Export STEP"),
    pdf: tr("PDF in serie exporteren", "Batch export PDF"),
    dxf: tr("DXF exporteren", "Export DXF"),
    save: tr("Alles opslaan", "Save all"),
    properties: tr("Eigenschappen lezen", "Read properties"),
    report: tr("Rapport maken", "Create report"),
  };
  useEffect(() => {
    const next = new URLSearchParams(search);
    for (const [key, value] of Object.entries({ q: query, cad: host, task, version })) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (next.toString() !== search.toString())
      navigate({ search: next.toString(), hash }, { replace: true });
  }, [query, host, task, version, search, hash, navigate]);
  const results = groups(locale)
    .map((group) => ({
      ...group,
      macros: [
        ...group.macros,
        ...additionalMacros
          .filter((m) => group.title.startsWith(m.software))
          .map((m) => ({ ...m, name: m.name[locale], note: m.note[locale] })),
      ]
        .map((m) => ({
          ...m,
          entry: macroManifest.macros.find((entry) => "/macros/" + entry.file === m.file)!,
        }))
        .filter(
          ({ entry, ...m }) =>
            (!host || entry.software === host) &&
            (!version || entry.targetVersion === version) &&
            (!task || task === entry.task) &&
            matchesCad(query, entry.software, entry.targetVersion, m.name, m.note, m.file),
        ),
    }))
    .filter((group) => group.macros.length);
  function filter(
    label: string,
    value: string,
    set: (val: string) => void,
    options: Record<string, string>,
  ) {
    return (
      <label className="grid gap-1 text-sm">
        {label}
        <select
          className="w-full min-w-0 rounded-lg border border-line bg-panel p-3"
          value={value}
          onChange={(event) => set(event.target.value)}
        >
          <option value="">{tr("Alle", "All")}</option>
          {value && !Object.hasOwn(options, value) && (
            <option value={value} disabled>
              {tr("Onbekend", "Unknown")} · {value}
            </option>
          )}
          {Object.entries(options).map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <section className="source-resources">
      <p className="mono muted">
        {groups(locale).reduce((sum, g) => sum + g.macros.length, additionalMacros.length)}{" "}
        {tx(locale, "downloadbare VBA-macro’s", "downloadable VBA macros")}
      </p>
      <p className="mt-2 text-sm">
        {tr(
          "De doelversie verwijst naar API-documentatie. Werking in die versie is niet bevestigd. Maak een back-up en test in een aparte map met uitsluitend kopieën geopend.",
          "The target version refers to API documentation. Compatibility is unconfirmed. Back up your files and test in a separate folder with only copies open.",
        )}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {filter(tr("CAD-pakket", "CAD software"), host, setHost, {
          SolidWorks: "SolidWorks",
          Inventor: "Inventor",
        })}
        {filter(tr("Taak", "Task"), task, setTask, tasks)}
        {filter(
          tr("API-doelversie", "API target version"),
          version,
          setVersion,
          Object.fromEntries(versions.map((v) => [v, v])),
        )}
      </div>
      <CadFilter
        value={query}
        onChange={setQuery}
        hint="Inventor PDF, SolidWorks STEP"
        count={results.reduce((n, group) => n + group.macros.length, 0)}
      />
      {(query || task || host || version) && (
        <button
          className="text-accent underline"
          type="button"
          onClick={() => {
            setQuery("");
            setTask("");
            setHost("");
            setVersion("");
          }}
        >
          {tr("Wis filters", "Clear filters")}
        </button>
      )}
      {!results.length && (
        <p>
          {tr(
            "Geen macro gevonden. Controleer de taak, het pakket en de doelversie.",
            "No macro found. Check the task, software and target version.",
          )}
        </p>
      )}
      <p className="mt-4 text-sm">{macroManifest.validationMethod[locale]}</p>
      <p className="text-sm">
        {tr(
          "Importeer het .bas-bestand via File > Import File. Laat bij plakken de regel Attribute VB_Name weg. Het PDF-batchverslag per tekening staat in het VBA-venster Direct (Ctrl+G).",
          "Import the .bas file via File > Import File. When pasting, omit the Attribute VB_Name line. See the VBA Immediate window (Ctrl+G) for the batch PDF report by drawing.",
        )}
      </p>
      {results.map((group) => (
        <section key={group.title}>
          <h2>{group.title}</h2>
          <p>{group.install}</p>
          <div>
            {group.macros.map((m) => (
              <article key={m.file}>
                <h3>{m.name}</h3>
                <p>{m.note}</p>
                <MacroValidation file={m.file} locale={locale} />
                <a
                  className="button secondary"
                  href={m.file}
                  download
                  aria-label={`${tx(locale, "Download", "Download")} ${m.name} (.bas)`}
                >
                  <Download size={16} />
                  Download .bas
                </a>
                <MacroChecksum hash={m.entry.sha256} />
                <CopyResult
                  text={m.code}
                  label={`${tx(locale, "Kopieer code voor", "Copy code for")} ${m.name}`}
                />
                <details>
                  <summary>
                    {tx(locale, `Bekijk VBA-code voor ${m.name}`, `View VBA code for ${m.name}`)}
                  </summary>
                  <pre>
                    <code>{m.code}</code>
                  </pre>
                </details>
              </article>
            ))}
          </div>
        </section>
      ))}
    </section>
  );
}
