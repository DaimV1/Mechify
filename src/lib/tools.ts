import { recognizeTask } from "./task-search.ts";
import type { Locale, Localized } from "@/lib/i18n/locale-context";

export type ToolSection = "tools" | "calculators" | "cad";

export type Tool = {
  id: string;
  section: ToolSection;
  /** URL slug within its section, e.g. section "tools" + slug "fit-tolerances" -> /tools/fit-tolerances */
  slug: string;
  title: Localized;
  standard: string;
  standardLabel?: Localized;
  blurb: Localized;
  tags: string[];
  /** "live" tools have a working calculator/reference page; "soon" render a coming-soon panel. */
  status: "live" | "soon";
};

export function getToolText(tool: Tool, locale: Locale) {
  return { title: tool.title[locale], blurb: tool.blurb[locale] };
}

export const SECTIONS: {
  id: ToolSection;
  label: Localized;
  href: string;
  description: Localized;
}[] = [
  {
    id: "tools",
    label: { nl: "Tools", en: "Tools" },
    href: "/tools",
    description: {
      nl: "Maatvoering, toleranties en verbindingsnormen opzoeken.",
      en: "Look up dimensions, tolerances and connection standards.",
    },
  },
  {
    id: "calculators",
    label: { nl: "Rekenmodules", en: "Calculators" },
    href: "/calculators",
    description: {
      nl: "Berekeningen voor sterkte, aandrijving en verspaning en het omrekenen van eenheden.",
      en: "Strength, drive and machining calculations and unit conversions.",
    },
  },
  {
    id: "cad",
    label: { nl: "CAD", en: "CAD" },
    href: "/cad",
    description: {
      nl: "CAD-bibliotheken en macro's voor SolidWorks en Inventor.",
      en: "CAD libraries and macros for SolidWorks and Inventor.",
    },
  },
];

export function getSectionText(section: (typeof SECTIONS)[number], locale: Locale) {
  return { label: section.label[locale], description: section.description[locale] };
}

export const TOOLS: Tool[] = [
  {
    id: "drive-power",
    section: "calculators",
    slug: "drive-power",
    title: { nl: "Koppel, vermogen & toerental", en: "Torque, power & speed" },
    standard: "P = T · ω",
    blurb: {
      nl: "Bereken één onbekende uit twee waarden, met expliciete eenheden.",
      en: "Calculate one unknown from two values, with explicit units.",
    },
    tags: ["kw", "motor", "rpm", "koppel", "vermogen"],
    status: "live",
  },
  {
    id: "transmission",
    section: "calculators",
    slug: "transmission",
    title: { nl: "Overbrengingsverhouding", en: "Transmission ratio" },
    standard: "i = n₁ / n₂",
    blurb: {
      nl: "Uitgaand toerental en koppel, met een instelbaar rendement.",
      en: "Output speed and torque with adjustable efficiency.",
    },
    tags: ["reductie", "aandrijving", "koppel", "toerental"],
    status: "live",
  },
  {
    id: "fit-tolerances",
    section: "tools",
    slug: "fit-tolerances",
    title: { nl: "Passingen", en: "Fits" },
    standard: "ISO 286",
    blurb: {
      nl: "Voorkeurpassingen H/JS/G/F/D tot Ø 3150 mm, met speling en overmaat per band.",
      en: "Preferred fits H/JS/G/F/D up to Ø 3150 mm, with clearance and interference per band.",
    },
    tags: [
      "h7",
      "g6",
      "h6",
      "js7",
      "f7",
      "d9",
      "k6",
      "n6",
      "p6",
      "s6",
      "c11",
      "speling",
      "overmaat",
      "boring",
      "as",
      "clearance",
      "interference",
      "fit",
      "bore",
      "shaft",
    ],
    status: "live",
  },
  {
    id: "iso-2768",
    section: "tools",
    slug: "iso-2768",
    title: { nl: "Algemene toleranties", en: "General tolerances" },
    standard: "ISO 2768",
    blurb: {
      nl: "Tabellen uit 1989 voor maat- en geometrische toleranties op bestaande tekeningen.",
      en: "1989 tables for dimensional and geometrical tolerances on existing drawings.",
    },
    tags: ["titelblok", "algemeen", "maat", "iso 2768", "mk", "title block", "general", "size"],
    status: "live",
  },
  {
    id: "keyways",
    section: "tools",
    slug: "keyways",
    title: { nl: "Spiebaan-toleranties", en: "Keyway tolerances" },
    standard: "DIN 6885",
    blurb: {
      nl: "Spiemaat en groefdiepte t₁/t₂ per as-diameter, met breedtetolerantie.",
      en: "Key size and groove depth t₁/t₂ per shaft diameter, with width tolerance.",
    },
    tags: ["spie", "naaf", "as", "din 6885", "p9", "n9", "js9", "key", "keyway", "hub", "shaft"],
    status: "live",
  },
  {
    id: "bearing-fits",
    section: "tools",
    slug: "bearing-fits",
    title: { nl: "Lagerpassingen", en: "Bearing fits" },
    standard: "SKF · ISO 286",
    blurb: {
      nl: "Groefkogellagers: vast/losse zijde, SKF-klassen tot Ø 50 mm.",
      en: "Deep groove ball bearings: fixed/floating side, SKF classes up to Ø 50 mm.",
    },
    tags: [
      "kogel",
      "vast",
      "los",
      "lager",
      "j6",
      "k5",
      "skf",
      "bearing",
      "ball",
      "fixed",
      "floating",
    ],
    status: "live",
  },
  {
    id: "seeger-grooves",
    section: "tools",
    slug: "seeger-grooves",
    title: { nl: "Seegerringgroef", en: "Circlip groove" },
    standard: "DIN 471 / 472",
    blurb: {
      nl: "Groefdiameter, breedte en diepte op as of in boring, tot Ø 100 mm.",
      en: "Groove diameter, width and depth on shaft or in bore, up to Ø 100 mm.",
    },
    tags: [
      "borgveer",
      "circlip",
      "zekerring",
      "zekeringring",
      "borgring",
      "borgveer",
      "seegerring",
      "snap ring",
      "retaining ring",
      "c-clip",
      "as",
      "boring",
      "din 471",
      "din 472",
      "retaining ring",
      "shaft",
      "bore",
    ],
    status: "live",
  },
  {
    id: "fasteners",
    section: "tools",
    slug: "fasteners",
    title: { nl: "Bevestigingsmateriaal", en: "Fasteners" },
    standard: "ISO 273 · VDI 2230",
    blurb: {
      nl: "M3–M24: doorlaatmaten, sleutelmaten en aandraaimoment 8.8 / 10.9 / 12.9.",
      en: "M3–M24: clearance holes, wrench sizes and tightening torque 8.8 / 10.9 / 12.9.",
    },
    tags: [
      "bout",
      "moer",
      "moment",
      "inbus",
      "m8",
      "vdi 2230",
      "iso 273",
      "bolt",
      "nut",
      "torque",
      "hex socket",
    ],
    status: "live",
  },
  {
    id: "o-ring-grooves",
    section: "tools",
    slug: "o-ring-grooves",
    title: { nl: "O-ringgroef", en: "O-ring groove" },
    standard: "ISO 3601-1 sizes · gland estimate",
    standardLabel: {
      nl: "ISO 3601-1 maten · groefschatting",
      en: "ISO 3601-1 sizes · gland estimate",
    },
    blurb: {
      nl: "ISO-koorden 1,80–7,00 mm: groefdiepte en -breedte, radiaal en axiaal.",
      en: "ISO cords 1.80–7.00 mm: groove depth and width, radial and axial.",
    },
    tags: [
      "afdichting",
      "koord",
      "radiaal",
      "axiaal",
      "iso 3601",
      "seal",
      "cord",
      "radial",
      "axial",
    ],
    status: "live",
  },
  {
    id: "edges",
    section: "tools",
    slug: "edges",
    title: { nl: "Richtlijnen kanten", en: "Sheet metal edge guidelines" },
    standard: "Plaatwerk",
    standardLabel: { nl: "Plaatwerk", en: "Sheet metal" },
    blurb: {
      nl: "Beenlengte en gat tot zetting controleren met de gereedschapstabellen van 247TailorSteel.",
      en: "Bend radius, minimum flange length, die width and Z-bend for sheet metal.",
    },
    tags: [
      "buigen",
      "plaat",
      "zetwerk",
      "k-factor",
      "bend allowance",
      "sheet metal",
      "bending",
      "flange",
    ],
    status: "live",
  },
  {
    id: "units",
    section: "calculators",
    slug: "units",
    title: { nl: "Eenheden", en: "Units" },
    standard: "SI · imperial",
    blurb: {
      nl: "Inch ↔ mm, °C ↔ K, dm³ ↔ L, lbf ↔ N, psi ↔ bar.",
      en: "Inch ↔ mm, °C ↔ K, dm³ ↔ L, lbf ↔ N, psi ↔ bar.",
    },
    tags: ["omrekenen", "inch", "kelvin", "newton", "liter", "psi", "bar", "convert", "conversion"],
    status: "live",
  },
  {
    id: "motor-specification",
    section: "calculators",
    slug: "motor-specification",
    title: { nl: "Motorspecificatie", en: "Motor sizing" },
    standard: "P = F·v",
    blurb: {
      nl: "Rollenbaan, band, helling of hijsen: toerental, kracht, koppel, vermogen en IEC-stap.",
      en: "Roller conveyor, belt, incline or hoist: speed, force, torque, power and IEC step.",
    },
    tags: ["kw", "koppel", "iec", "aandrijving", "torque", "power", "drive", "conveyor", "hoist"],
    status: "live",
  },
  {
    id: "pneumatic-cylinder",
    section: "calculators",
    slug: "pneumatic-cylinder",
    title: { nl: "Pneumatische cilinder", en: "Pneumatic cylinder" },
    standard: "ISO 15552 · 6432",
    blurb: {
      nl: "Bereken kracht, boring of werkdruk bij uit- en inschuiven.",
      en: "Calculate force, bore or pressure for extension and retraction.",
    },
    tags: [
      "pneumatiek",
      "cilinderkracht",
      "zuigerdiameter",
      "cilinderdiameter",
      "werkdruk",
      "bore",
      "air pressure",
      "festo",
      "smc",
      "bar",
      "zuiger",
      "kracht",
      "pneumatic",
      "piston",
      "force",
      "bore",
    ],
    status: "live",
  },
  {
    id: "buckling",
    section: "calculators",
    slug: "buckling",
    title: { nl: "Knikberekening", en: "Buckling calculation" },
    standard: "Euler",
    blurb: {
      nl: "Euler-knik van een slanke staaf: F_cr, kritieke spanning en slankheid λ.",
      en: "Euler buckling of a slender column: F_cr, critical stress and slenderness λ.",
    },
    tags: [
      "euler",
      "kritieke last",
      "slankheid",
      "staaf",
      "kolom",
      "buckling",
      "critical load",
      "slenderness",
      "column",
    ],
    status: "live",
  },
  {
    id: "bolted-joint",
    section: "calculators",
    slug: "bolted-joint",
    title: { nl: "Boutlast en klemkracht", en: "Bolt load and clamp force" },
    standard: "F_KR · F_S,max",
    blurb: {
      nl: "Vereenvoudigd model: restklemkracht F_KR en maximale boutkracht F_S,max. Geen volledige VDI 2230-verificatie.",
      en: "Simplified model: residual clamp force F_KR and maximum bolt force F_S,max. Not a complete VDI 2230 verification.",
    },
    tags: [
      "bout",
      "voorspankracht",
      "klemkracht",
      "vdi 2230",
      "verbinding",
      "bolt",
      "preload",
      "clamp load",
      "joint",
    ],
    status: "live",
  },
  {
    id: "bearing-life",
    section: "calculators",
    slug: "bearing-life",
    title: { nl: "Lagerlevensduur (L10 / L10h)", en: "Bearing life (L10 / L10h)" },
    standard: "ISO 281",
    blurb: {
      nl: "Basis-levensduur L10/L10h, betrouwbaarheidsfactor a1 en statische veiligheid S0 = C0/P0.",
      en: "Basic rating life L10/L10h, reliability factor a1, and static safety S0 = C0/P0.",
    },
    tags: [
      "lager",
      "levensduur",
      "l10",
      "iso 281",
      "kogellager",
      "rollager",
      "bearing",
      "life",
      "rating life",
      "ball bearing",
      "roller bearing",
    ],
    status: "live",
  },
  {
    id: "beam-deflection",
    section: "calculators",
    slug: "beam-deflection",
    title: { nl: "Doorbuiging balk", en: "Beam deflection" },
    standard: "Puntlast · UDL",
    standardLabel: { nl: "Puntlast · verdeelde last", en: "Point load · UDL" },
    blurb: {
      nl: "Doorbuiging van een balk onder een puntlast of gelijkmatig verdeelde last: vrij opgelegd of uitkraging.",
      en: "Deflection of a beam under a point load or uniformly distributed load: simply supported or cantilever.",
    },
    tags: [
      "puntlast",
      "buiging",
      "doorbuiging",
      "balk",
      "verdeelde last",
      "point load",
      "bending",
      "deflection",
      "beam",
      "cantilever",
      "udl",
    ],
    status: "live",
  },
  {
    id: "shaft-diameter",
    section: "calculators",
    slug: "shaft-diameter",
    title: { nl: "Asdiameter bij torsie", en: "Shaft diameter under torsion" },
    standard: "τ = 16T/(πd³)",
    blurb: {
      nl: "Minimale asdiameter uit koppel en toelaatbare schuifspanning; controleer optioneel een gekozen diameter.",
      en: "Minimum shaft diameter from torque and allowable shear stress; optionally check a chosen diameter.",
    },
    tags: [
      "as",
      "torsie",
      "koppel",
      "schuifspanning",
      "diameter",
      "shaft",
      "torsion",
      "torque",
      "shear stress",
      "roark",
      "shigley",
    ],
    status: "live",
  },
  {
    id: "tolerance-stack",
    section: "calculators",
    slug: "tolerance-stack",
    title: { nl: "Tolerantieketen", en: "Tolerance stack-up" },
    standard: "Worst case · RSS",
    blurb: {
      nl: "Bepaal de uiterste sluitmaten en de statistische spreiding of verdeel het tolerantiebudget.",
      en: "Find worst-case limits and statistical spread for a linear chain or work back from a tolerance budget.",
    },
    tags: [
      "maatketen",
      "tolerantiestapeling",
      "sluitmaat",
      "speling",
      "stackup",
      "root sum square",
      "clearance",
    ],
    status: "live",
  },
  {
    id: "material-weight",
    section: "calculators",
    slug: "material-weight",
    title: { nl: "Materiaalmassa", en: "Material mass" },
    standard: "m = ρV",
    blurb: {
      nl: "Bereken de massa van een plaat, as, buis of koker. Reken terug naar lengte of gebruik een eigen volume.",
      en: "Find the mass of a plate, shaft or tube. Solve for length or enter a custom volume.",
    },
    tags: [
      "gewicht",
      "dichtheid",
      "staal",
      "aluminium",
      "rvs",
      "kg",
      "weight",
      "density",
      "steel",
      "pipe",
    ],
    status: "live",
  },
  {
    id: "threads",
    section: "calculators",
    slug: "threads",
    title: { nl: "Schroefdraad en tapboren", en: "Threads and tap drills" },
    standard: "M3 – M16",
    blurb: {
      nl: "Zoek de boormaat voor gangbare grove metrische draad en controleer de inschroeflengte en verzinking.",
      en: "Look up drill sizes for selected coarse metric threads and check engagement and countersink geometry.",
    },
    tags: [
      "tapgat",
      "tappen",
      "kerngat",
      "doorvoergat",
      "spoed",
      "tap drill",
      "clearance hole",
      "pitch",
      "tapping",
    ],
    status: "live",
  },
  {
    id: "profile-selector",
    section: "calculators",
    slug: "profile-selector",
    title: { nl: "Profielkeuze op doorbuiging", en: "Beam profile selector" },
    standard: "IPE · HEA · RHS",
    blurb: {
      nl: "Vergelijk profielen voor een vrij opgelegde balk met middenlast op basis van een doorbuigingsgrens.",
      en: "Compare profiles against a deflection limit for a simply supported beam with a central point load.",
    },
    tags: [
      "profielkeuze",
      "koker",
      "traagheidsmoment",
      "puntlast",
      "staalprofiel",
      "section",
      "rectangular tube",
    ],
    status: "live",
  },
  {
    id: "pneumatic-flow",
    section: "calculators",
    slug: "pneumatic-flow",
    title: { nl: "Cilindersnelheid en luchtdebiet", en: "Cylinder speed and air flow" },
    standard: "Q · v · t",
    blurb: {
      nl: "Schat het benodigde luchtdebiet, de zuigersnelheid of de slagtijd voor uit- en inschuiven.",
      en: "Estimate air flow, piston speed or stroke time for extension and retraction.",
    },
    tags: [
      "pneumatiek",
      "perslucht",
      "luchtverbruik",
      "cilindertijd",
      "debiet",
      "flow rate",
      "compressed air",
      "pneumatics",
    ],
    status: "live",
  },
  {
    id: "combined-shaft",
    section: "calculators",
    slug: "combined-shaft",
    title: { nl: "As bij buiging en torsie", en: "Shaft bending and torsion" },
    standard: "Von Mises",
    blurb: {
      nl: "Bepaal de vergelijkspanning of de minimale diameter van een massieve ronde as bij statische belasting.",
      en: "Calculate equivalent stress or minimum diameter for a solid round shaft under combined static loads.",
    },
    tags: [
      "gecombineerde belasting",
      "asdiameter",
      "buigmoment",
      "koppel",
      "combined loading",
      "bending moment",
      "torque",
    ],
    status: "live",
  },
  {
    id: "spring",
    section: "calculators",
    slug: "spring",
    title: { nl: "Schroefdrukveer", en: "Compression spring" },
    standard: "F = k · s",
    blurb: {
      nl: "Bereken veerconstante, kracht, indrukking en draadspanning voor een drukveer van ronde draad.",
      en: "Calculate spring rate, force, deflection and wire stress for a round-wire helical compression spring.",
    },
    tags: [
      "veer",
      "veerkracht",
      "stijfheid",
      "draaddiameter",
      "wahl",
      "coil",
      "stiffness",
      "wire diameter",
    ],
    status: "live",
  },
  {
    id: "weld",
    section: "calculators",
    slug: "weld",
    title: { nl: "Hoeklas op afschuiving", en: "Fillet weld in shear" },
    standard: "τ = F / (a · L)",
    blurb: {
      nl: "Schat de benodigde keeldikte, effectieve laslengte of gemiddelde schuifspanning bij gelijkmatige langsbelasting.",
      en: "Estimate throat thickness, effective length or average shear stress under uniform longitudinal loading.",
    },
    tags: ["lasnaad", "lassen", "a-maat", "lasverbinding", "welding", "weld sizing", "throat"],
    status: "live",
  },
  {
    id: "conveyor",
    section: "calculators",
    slug: "conveyor",
    title: { nl: "Transportbandaandrijving", en: "Belt conveyor drive" },
    standard: "P = F · v / η",
    blurb: {
      nl: "Bepaal bandsnelheid, aandrijfkracht, trommelkoppel en motorvermogen voor een horizontale transportband.",
      en: "Estimate belt speed, drive force, roller torque and motor power for a horizontal conveyor.",
    },
    tags: ["transportband", "bandtransporteur", "trommel", "toerental", "belt speed", "roller rpm"],
    status: "live",
  },
  {
    id: "thermal-expansion",
    section: "calculators",
    slug: "thermal-expansion",
    title: { nl: "Thermische uitzetting", en: "Thermal expansion" },
    standard: "ΔL = α · L · ΔT",
    blurb: {
      nl: "Bereken vrije lengteverandering, temperatuurverschil of beginlengte en vergelijk de uitzetting van twee onderdelen.",
      en: "Solve for free expansion, temperature change or initial length and compare two parts for differential movement.",
    },
    tags: [
      "uitzettingscoëfficiënt",
      "krimp",
      "temperatuur",
      "lengteverschil",
      "speling",
      "linear expansion",
      "shrinkage",
      "clearance",
    ],
    status: "live",
  },
  {
    id: "measurement",
    section: "calculators",
    slug: "measurement",
    title: { nl: "Maatcontrole", en: "Dimension check" },
    standard: "mm · µm",
    blurb: {
      nl: "Vergelijk een gemeten maat met de grensmaten van as of boring of met eigen toleranties. Neem de meetonzekerheid mee.",
      en: "Compare measurements against shaft or bore limits or custom tolerances. Account for measurement uncertainty.",
    },
    tags: [
      "werkplaats",
      "workshop",
      "meten",
      "passing",
      "H7/g6",
      "H7/h6",
      "schuifmaat",
      "micrometer",
      "inspection",
      "measured fit",
      "caliper",
    ],
    status: "live",
  },
  {
    id: "roughness",
    section: "calculators",
    slug: "roughness",
    title: { nl: "Oppervlakteruwheid", en: "Surface roughness" },
    standard: "Ra · Rz",
    blurb: {
      nl: "Vergelijk een gemeten Ra of Rz met de opgegeven bovengrens en reken om tussen micrometer en micro-inch.",
      en: "Compare a measured Ra or Rz with its upper limit and convert between micrometres and microinches.",
    },
    tags: [
      "werkplaats",
      "workshop",
      "ruwheidsmeter",
      "oppervlaktekwaliteit",
      "surface finish",
      "µin",
      "µm",
      "profilometer",
    ],
    status: "live",
  },
  {
    id: "machining",
    section: "calculators",
    slug: "machining",
    title: { nl: "Toerental en voeding", en: "Spindle speed and feed" },
    standard: "m/min · rpm · mm/min",
    blurb: {
      nl: "Bereken het spiltoerental en de voedingssnelheid uit de snijsnelheid, diameter en voeding.",
      en: "Calculate spindle speed and feed rate from cutting speed, diameter and feed.",
    },
    tags: [
      "werkplaats",
      "workshop",
      "verspanen",
      "boren",
      "frezen",
      "draaien",
      "drilling",
      "milling",
      "turning",
    ],
    status: "live",
  },
  {
    id: "bolt-circle",
    section: "calculators",
    slug: "bolt-circle",
    title: { nl: "Steekcirkel", en: "Bolt circle" },
    standard: "PCD · X/Y",
    blurb: {
      nl: "Bepaal de X- en Y-coördinaten van gelijkmatig verdeelde gaten op een steekcirkel.",
      en: "Find the X and Y coordinates of equally spaced holes on a pitch circle.",
    },
    tags: [
      "werkplaats",
      "workshop",
      "gatencirkel",
      "gatenpatroon",
      "flens",
      "flange",
      "hole pattern",
    ],
    status: "live",
  },
  {
    id: "taper",
    section: "calculators",
    slug: "taper",
    title: { nl: "Conus", en: "Taper" },
    standard: "Ø · mm · °",
    blurb: {
      nl: "Bereken de conushoek en de halve hoek uit de twee diameters en de axiale lengte.",
      en: "Calculate the included angle and half-angle of a taper from two diameters and the axial length.",
    },
    tags: ["werkplaats", "workshop", "coniciteit", "kegel", "draaibank", "cone", "lathe"],
    status: "live",
  },
  {
    id: "thread-id",
    section: "calculators",
    slug: "thread-id",
    title: { nl: "Schroefdraad herkennen", en: "Thread identification" },
    standard: "Ø · P",
    blurb: {
      nl: "Vergelijk buitendraad met metrische draad, BSP, NPT, UNC en UNF. Zoek tapboormaten voor fijne draad op.",
      en: "Compare external threads with metric, BSP, NPT, UNC and UNF sizes. Look up tap drills for fine threads.",
    },
    tags: [
      "werkplaats",
      "workshop",
      "draad herkennen",
      "fijne schroefdraad",
      "fijnmetrisch",
      "tapgat",
      "thread gauge",
      "fine pitch",
      "BSPP BSPT TPI pipe thread gasdraad",
    ],
    status: "live",
  },
  {
    id: "bolt-length",
    section: "calculators",
    slug: "bolt-length",
    title: { nl: "Boutlengte", en: "Bolt length" },
    standard: "mm",
    blurb: {
      nl: "Bepaal de benodigde boutlengte voor een verbinding en houd rekening met de uitsparing voor de boutkop.",
      en: "Estimate the required bolt length for a joint, allowing for the bolt head recess.",
    },
    tags: [
      "werkplaats",
      "workshop",
      "klemlengte",
      "verzinking",
      "kopverzinking",
      "boutkop",
      "counterbore",
      "grip length",
    ],
    status: "live",
  },
  {
    id: "cad-resources",
    section: "cad",
    slug: "resources",
    title: { nl: "CAD-bibliotheken", en: "CAD libraries" },
    standard: "Bronnen",
    standardLabel: { nl: "Bronnen", en: "Resources" },
    blurb: {
      nl: "3D-modellen, componenten, plaatwerk en naslagwerken.",
      en: "3D models, components, sheet metal and reference resources.",
    },
    tags: ["grabcad", "mcmaster", "model", "resources", "library"],
    status: "live",
  },
  {
    id: "macros",
    section: "cad",
    slug: "macros",
    title: { nl: "Macro-bibliotheek", en: "Macro library" },
    standard: "SolidWorks · Inventor",
    blurb: {
      nl: "Kopieerbare VBA-macro's: STEP-export, batch opslaan, eigenschappen tonen.",
      en: "Copy-ready VBA macros: STEP export, batch save, show properties.",
    },
    tags: ["vba", "macro", "solidworks", "inventor", "step", "export", "properties"],
    status: "live",
  },
];

export function toolHref(tool: Tool) {
  return `/${tool.section}/${tool.slug}`;
}

export function toolsInSection(section: ToolSection) {
  return TOOLS.filter((t) => t.section === section);
}

export function findTool(section: ToolSection, slug: string) {
  return TOOLS.find((t) => t.section === section && t.slug === slug) ?? null;
}

function foldQuery(s: string) {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/ø/gi, "o")
    .toLowerCase()
    .replace(/\b(iso|din|vdi)(?=\d)/g, "$1 ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export const DIAMETER_KEY = "mechify-diameter";

function inRange(raw: string, min?: number, max?: number) {
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n)) return false;
  if (min != null && n < min) return false;
  if (max != null && n > max) return false;
  return true;
}

/** Remembers the last diameter entered across tools, so switching tools keeps a sensible starting value. */
export function readStoredDiameter({
  min,
  max,
  fallback = "20",
}: {
  min?: number;
  max?: number;
  fallback?: string;
} = {}) {
  if (typeof window === "undefined") {
    return inRange(fallback, min, max) ? fallback : "";
  }
  try {
    const raw = sessionStorage.getItem(DIAMETER_KEY);
    if (raw && /^\d{1,4}$/.test(raw) && inRange(raw, min, max)) return raw;
  } catch {
    /* Storage is optional. */
  }
  if (inRange(fallback, min, max)) return fallback;
  return "";
}

export function storeDiameter(value: string) {
  if (typeof window === "undefined") return;
  try {
    if (/^\d{1,4}$/.test(value)) sessionStorage.setItem(DIAMETER_KEY, value);
  } catch {
    /* Storage is optional. */
  }
}

/** Matches against both languages' title/blurb regardless of the active UI locale, so search works either way. */
export function matchTools(query: string, tools: Tool[] = TOOLS): Tool[] {
  const recognized = recognizeTask(query);
  if (recognized) return tools.filter((tool) => Object.hasOwn(recognized.toolkit, tool.id));
  const tokens = foldQuery(query).split(" ").filter(Boolean);
  if (tokens.length === 0) return tools;
  return tools.filter((tool) => {
    const hay = foldQuery(
      [
        tool.title.nl,
        tool.title.en,
        tool.standard,
        tool.standardLabel?.nl,
        tool.standardLabel?.en,
        tool.blurb.nl,
        tool.blurb.en,
        tool.id,
        ...tool.tags,
      ].join(" "),
    );
    return tokens.every((token) => hay.includes(token));
  });
}
