import { useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { matchesCad } from "@/lib/cad-search";
import { tx, useLocale } from "@/lib/i18n/locale";
import { CadFilter } from "./cad-filter";

const types = {
  library: ["CAD-bibliotheek", "CAD library"],
  maker: ["Fabrikant", "Manufacturer"],
  supplier: ["Leverancier", "Supplier"],
  standard: ["Norminstantie", "Standards body"],
  reference: ["Naslag", "Reference"],
  blog: ["Blog", "Blog"],
} as const;

type Resource = {
  name: string;
  href: string;
  type: keyof typeof types;
  language: "NL" | "EN";
  nl: string;
  en: string;
  packages?: string[];
  formats?: string[];
  unconfirmed?: boolean;
};

// Format examples from supplier catalogues, not a promise for every part.
// MISUMI: https://uk.misumi-ec.com/en/services/faq-and-tutorials/details/which-cad-file-formats-are-available/
// igus: https://blog.igus.nl/gratis-cad-bibliotheek/
const sources: Resource[] = [
  {
    name: "TraceParts",
    href: "https://www.traceparts.com/en",
    type: "library",
    language: "EN",
    packages: ["SOLIDWORKS", "Inventor", "CATIA", "AutoCAD"],
    formats: ["STEP", "STL"],
    nl: "Fabrikantencatalogi met bouten, lagers en pneumatiek.",
    en: "Manufacturer catalogues for bolts, bearings and pneumatics.",
  },
  {
    name: "3Dfindit (CADENAS)",
    href: "https://www.3dfindit.com/en",
    type: "library",
    language: "EN",
    packages: ["SOLIDWORKS", "Inventor", "Creo"],
    formats: ["STEP", "DWG"],
    nl: "Zoek op merk of normnummer. PARTcommunity verwijst naar deze bibliotheek.",
    en: "Search by brand or standard number. PARTcommunity redirects to this library.",
  },
  {
    name: "3D ContentCentral",
    href: "https://www.3dcontentcentral.com/",
    type: "library",
    language: "EN",
    unconfirmed: true,
    packages: ["SOLIDWORKS"],
    nl: "Leveranciersmodellen en bijdragen van gebruikers.",
    en: "Supplier models and user contributions.",
  },
  {
    name: "GrabCAD Library",
    href: "https://grabcad.com/library",
    type: "library",
    language: "EN",
    unconfirmed: true,
    nl: "Modellen van gebruikers. Controleer het bestandsformaat en de geometrie per upload.",
    en: "Community models. Check the file format and geometry for each upload.",
  },
  {
    name: "McMaster-Carr",
    href: "https://www.mcmaster.com/cad-models/",
    type: "supplier",
    language: "EN",
    packages: ["SOLIDWORKS"],
    formats: ["STEP", "SLDPRT", "Parasolid"],
    nl: "Standaardonderdelen. Let op het verschil tussen inch- en metrische maten.",
    en: "Standard hardware. Distinguish inch and metric dimensions.",
  },
  {
    name: "MISUMI",
    href: "https://uk.misumi-ec.com/",
    type: "supplier",
    language: "EN",
    packages: ["Inventor", "SOLIDWORKS", "CATIA", "Creo", "NX", "Solid Edge"],
    formats: ["STEP", "IGES", "IPT", "SLDPRT"],
    nl: "Configureerbare assen, geleidingen en platen.",
    en: "Configurable shafts, guides and plates.",
  },
  {
    name: "SKF",
    href: "https://www.skf.com/nl",
    type: "maker",
    language: "NL",
    unconfirmed: true,
    nl: "Lagers en passingadvies. Controleer CAD-opties per product.",
    en: "Bearings and fit guidance. Check CAD options for each product.",
  },
  {
    name: "igus",
    href: "https://www.igus.nl/",
    type: "maker",
    language: "NL",
    formats: ["STEP", "IGES", "DWG"],
    nl: "Kunststof glijlagers, energiekettingen en lineaire geleidingen.",
    en: "Plastic plain bearings, energy chains and linear guides.",
  },
  {
    name: "Elesa+Ganter",
    href: "https://www.elesa-ganter.nl/machine-elementen",
    type: "maker",
    language: "NL",
    unconfirmed: true,
    nl: "Handgrepen, stelvoeten en indexeerbouten. Controleer het CAD-formaat per product.",
    en: "Handles, levelling feet and indexing plungers. Check the CAD format for each item.",
  },
  {
    name: "norelem",
    href: "https://www.norelem.co.uk/en/cad",
    type: "maker",
    language: "EN",
    packages: ["SOLIDWORKS", "Inventor", "Creo", "CATIA", "NX"],
    nl: "CAD-bibliotheek voor normdelen en opspantechniek.",
    en: "CAD library for standard parts and clamping systems.",
  },
  {
    name: "Fabory",
    href: "https://www.fabory.com/nl",
    type: "supplier",
    language: "NL",
    nl: "Bevestigingsmateriaal, DIN- en ISO-aanduidingen en technische gegevens.",
    en: "Fasteners, DIN and ISO designations and technical data.",
  },
  {
    name: "247TailorSteel",
    href: "https://247tailorsteel.com/nl/aanleverspecificaties/richtlijnen-voor-kanten",
    type: "maker",
    language: "NL",
    nl: "Richtlijnen voor kanten van plaatwerk, buigradii en minimale beenlengtes.",
    en: "Sheet metal bending guidelines, bend radii and minimum leg lengths.",
  },
  {
    name: "Rotor Clip DSH-25",
    href: "https://www.rotorclip.com/product/dsh-25/",
    type: "maker",
    language: "EN",
    nl: "Seegerring en asgroef voor Ø25 mm. Controleer het model in gemonteerde toestand.",
    en: "Circlip and groove on a 25 mm shaft. Check the model in its installed state.",
  },
  {
    name: "Xometry",
    href: "https://www.xometry.com/resources/",
    type: "supplier",
    language: "EN",
    nl: "Ontwerprichtlijnen voor plaatwerk, CNC en 3D-printen.",
    en: "Design guides for sheet metal, CNC and 3D printing.",
  },
  {
    name: "Protolabs",
    href: "https://www.protolabs.com/resources/",
    type: "supplier",
    language: "EN",
    nl: "Ontwerprichtlijnen voor spuitgieten en CNC.",
    en: "Design guides for injection moulding and CNC.",
  },
  {
    name: "ISO Online Browsing Platform",
    href: "https://www.iso.org/obp/ui/",
    type: "standard",
    language: "EN",
    nl: "Zoek naar ISO 286, GPS en veiligheid. JavaScript vereist. Soms is alleen een voorbeeld beschikbaar.",
    en: "Find ISO 286, GPS and safety standards. JavaScript required. Some standards only offer a preview.",
  },
  {
    name: "MatWeb",
    href: "https://www.matweb.com/",
    type: "reference",
    language: "EN",
    unconfirmed: true,
    nl: "Materiaaleigenschappen van metalen, kunststoffen en composieten.",
    en: "Material properties for metals, plastics and composites.",
  },
  {
    name: "AmesWeb",
    href: "https://amesweb.info/fits-tolerances/preferred-tolerances-table.aspx",
    type: "reference",
    language: "EN",
    nl: "Voorkeurspassingen zoals H7/g6. Controleer tegen de voorgeschreven norm.",
    en: "Preferred fits such as H7/g6. Check against the specified standard.",
  },
  {
    name: "Duursma",
    href: "https://duursma.nl/kennis/Kennis/Lagerpassingen-en-toleranties",
    type: "supplier",
    language: "NL",
    nl: "Lagerpassingen, belastingsrichting en toleranties voor huis en as.",
    en: "Bearing fits, load direction and housing and shaft tolerances.",
  },
  {
    name: "verspanen-metaal",
    href: "https://verspanenmuzo.wordpress.com/2015/02/24/seegerring-groef-tabbel/",
    type: "blog",
    language: "NL",
    nl: "Werkplaatstabel voor seegerringgroeven volgens DIN 471/472. Controleer de maat bij de fabrikant.",
    en: "Workshop table for DIN 471/472 circlip grooves. Confirm dimensions with the manufacturer.",
  },
  {
    name: "Würth",
    href: "https://www.wurth.nl/nl/wuerth_nl/uw_branche/architecten_en_planners/din__en_normdelen/voorspan_en_aandraaimoment_3/voorspanaandraai.php",
    type: "supplier",
    language: "NL",
    nl: "Voorspanning en aandraaimoment bij μ = 0,14. Raadpleeg de voorwaarden bij de VDI 2230-tabel.",
    en: "Preload and tightening torque at μ = 0.14. Review the assumptions accompanying the VDI 2230 table.",
  },
  {
    name: "Engineering ToolBox",
    href: "https://www.engineeringtoolbox.com/",
    type: "reference",
    language: "EN",
    unconfirmed: true,
    nl: "Dichtheden, schroefdraad en eenheden. Controleer kritieke waarden bij de oorspronkelijke bron.",
    en: "Densities, threads and units. Check critical values against the primary source.",
  },
];

const packages = [...new Set(sources.flatMap((s) => s.packages ?? []))].sort();
const formats = [...new Set(sources.flatMap((s) => s.formats ?? []))].sort();

export function ReferenceResources() {
  const { locale } = useLocale();
  const tr = (nl: string, en: string) => tx(locale, nl, en);
  const [params] = useSearchParams();
  const { hash } = useLocation();
  const navigate = useNavigate();
  const [filters, setFilters] = useState(() => ({
    q: params.get("q") ?? "",
    pkg: params.get("pkg") ?? "",
    format: params.get("format") ?? "",
    source: params.get("source") ?? "",
  }));
  function update(change: Partial<typeof filters>) {
    const values = { ...filters, ...change };
    setFilters(values);
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    navigate({ search: next.toString(), hash }, { replace: true });
  }
  const { q, pkg, format, source } = filters;
  const results = sources.filter(
    (s) =>
      (!pkg || s.packages?.includes(pkg)) &&
      (!format || s.formats?.includes(format)) &&
      (!source || s.type === source) &&
      matchesCad(
        q,
        s.name,
        s.nl,
        s.en,
        ...types[s.type],
        ...(s.formats ?? []),
        ...(s.packages ?? []),
      ),
  );
  return (
    <section className="source-resources">
      <CadFilter
        value={q}
        onChange={(v) => update({ q: v })}
        hint="STEP, SKF, DIN 471"
        count={results.length}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        {(
          [
            ["pkg", tr("CAD-pakket", "CAD software"), packages],
            ["format", tr("Bestandstype", "File type"), formats],
            ["source", tr("Soort bron", "Source type"), Object.keys(types)],
          ] as const
        ).map(([field, label, choices]) => (
          <label key={field} className="text-sm">
            {label}
            <select
              className="mt-1 block w-full min-w-0 rounded-md border border-line-strong bg-paper p-3 text-base text-ink"
              value={filters[field]}
              onChange={(event) => update({ [field]: event.target.value })}
            >
              <option value="">{tr("Alle", "All")}</option>
              {filters[field] && !choices.some((v) => v === filters[field]) && (
                <option disabled value={filters[field]}>
                  {tr("Onbekend", "Unknown")}
                </option>
              )}
              {choices.map((option) => (
                <option key={option} value={option}>
                  {field === "source"
                    ? types[option as keyof typeof types][locale === "nl" ? 0 : 1]
                    : option}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="my-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="rounded border border-line-strong px-3 py-2 text-sm"
          onClick={() => update({ q: "", pkg: "", format: "", source: "" })}
        >
          {tr("Wis filters", "Clear filters")}
        </button>
        {!results.length && (
          <p>
            {tr(
              "Geen bron gevonden. Probeer minder filters.",
              "No matching sources. Try fewer filters.",
            )}
          </p>
        )}
      </div>
      <div className="grid gap-x-6 md:grid-cols-2">
        {results.map((s) => (
          <article key={s.href} className="min-w-0">
            <p className="mb-2 text-sm text-accent">
              {types[s.type][locale === "nl" ? 0 : 1]} · {s.language}
            </p>
            <h2 className="text-xl font-semibold">
              <a
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:underline"
              >
                {s.name}
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </h2>
            <p>{s[locale]}</p>
            {(s.packages || s.formats) && (
              <p className="mt-2 text-sm text-muted">
                {[...(s.packages ?? []), ...(s.formats ?? [])].join(" · ")}
              </p>
            )}
            {s.unconfirmed && (
              <p className="mt-2 text-sm text-muted">
                {tr("Bereikbaarheid niet bevestigd.", "Link availability unconfirmed.")}
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
