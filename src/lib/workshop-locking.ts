type Copy = readonly [string, string];

type LockingTask = {
  id: string;
  label: Copy;
  condition: Copy;
  fallback: Copy;
  product: string;
  use: Copy;
  prepare: Copy;
  caution: Copy;
  source: string;
  detail?: { url: string; label: Copy };
};

const adhesives =
  "https://next.henkel-adhesives.com/nl/en/products/industrial-adhesives/central-pdp.html/";

// Conservative card limits from the MRO diametrical clearance table.
// The online 641 page lists a different "gap fill" quantity. Do not mix the two.
const clearanceTable = {
  url: "https://dm.henkel-dam.com/is/content/henkel/Catalogue_MRO-General-Catalogue_UAE_IMR#page=2",
  label: ["Diametrale speling · Henkel §3", "Diametrical clearance · Henkel §3"],
} as const;

export const lockingTasks: readonly LockingTask[] = [
  {
    id: "bolt",
    label: ["Bout tegen lostrillen borgen", "Stop a bolt loosening"],
    condition: [
      "Metalen bout en moer, middelsterk en met handgereedschap los te nemen",
      "Metal bolt and nut, medium strength, removable with hand tools",
    ],
    fallback: [
      "Controleer materiaal en vereiste borgsterkte. Vraag bij kunststof of permanente borging om een specifieke keuze.",
      "Check materials and required strength. Obtain a specific selection for plastics or permanent locking.",
    ],
    product: "LOCTITE 243",
    use: ["Middelsterke schroefdraadborging", "Medium-strength threadlocker"],
    prepare: [
      "Reinig en droog de draad. Breng het middel aan waar de moer aangrijpt. Monteer volgens het voorgeschreven aanhaalmoment voor deze toepassing.",
      "Clean and dry the threads. Apply where the nut engages. Assemble to the specified torque for this application.",
    ],
    caution: [
      "Voeg geen vet toe. Controleer de volledige uitharding vóór belasting, vooral op RVS of gecoate draad.",
      "Do not add grease. Verify full cure before loading, especially on stainless or coated threads.",
    ],
    source: adhesives + "loctite-243/BP000000316211.html",
  },
  {
    id: "bearing",
    label: ["Lager in huis monteren", "Mount a bearing in a housing"],
    condition: [
      "Vaste buitenring in staal, verlijmen toegestaan, demontage voor onderhoud. Huis-Ø min buitenring-Ø is positief en maximaal 0,10 mm",
      "Fixed outer ring in steel, bonding permitted, removal for service. Housing ID minus ring OD is positive and at most 0.10 mm",
    ],
    fallback: [
      "Controleer de passing en welke ring moet kunnen verschuiven. Volg het montagevoorschrift van de lagerfabrikant.",
      "Check the fit and which ring must slide. Follow the bearing manufacturer's installation procedure.",
    ],
    product: "LOCTITE 641",
    detail: clearanceTable,
    use: ["Demonteerbare cilindrische borging", "Serviceable cylindrical retention"],
    prepare: [
      "Ontvet de pasvlakken en houd lijm weg van afdichtingen en loopbanen.",
      "Degrease mating faces and keep adhesive off seals and raceways.",
    ],
    caution: [
      "Laat de ring vrij als de constructie axiale verschuiving vereist. Laat volledig uitharden vóór belasting.",
      "Leave the ring free if the design requires axial movement. Allow full cure before loading.",
    ],
    source: adhesives + "loctite-641/BP000000153498.html",
  },
  {
    id: "sleeve",
    label: ["Bus op as vastzetten", "Secure a sleeve to a shaft"],
    condition: [
      "Stalen bus en as, sterke permanente verlijming voorgeschreven. Binnen-Ø bus min as-Ø is positief en maximaal 0,25 mm",
      "Steel sleeve and shaft, high-strength permanent bonding specified. Sleeve ID minus shaft OD is positive and at most 0.25 mm",
    ],
    fallback: [
      "Controleer passing, belasting en demontage-eis. Laat een versleten zitting beoordelen vóór reparatie.",
      "Check fit, loading and service requirements. Have worn seats assessed before repair.",
    ],
    product: "LOCTITE 638",
    detail: clearanceTable,
    use: ["Sterke cilindrische borging", "High-strength cylindrical retention"],
    prepare: [
      "Ontvet en droog de pasvlakken. Breng bij schuifpassing op beide vlakken aan.",
      "Degrease and dry the mating faces. Apply to both faces on slip fits.",
    ],
    caution: [
      "Laat volledig uitharden vóór belasting. Controleer of de verbinding het vereiste koppel kan overbrengen.",
      "Allow full cure before loading. Verify torque capacity through the joint design.",
    ],
    source:
      "https://next.henkel-adhesives.com/de/en/products/industrial-adhesives/central-pdp.html/loctite-638/BP000000450822.html",
  },
  {
    id: "air",
    label: ["Persluchtfitting afdichten", "Seal a compressed-air fitting"],
    condition: [
      "Fijne metaaldraad die op de draad afdicht, vloeibare afdichting toegestaan",
      "Fine metal threads sealing on the threads, liquid sealant allowed",
    ],
    fallback: [
      "Controleer het afdichtvlak. Bij een O-ring, vlakke afdichting of voorbehandelde draad volg je het fittingvoorschrift.",
      "Check the sealing face. For an O-ring, face seal or pre-coated thread, follow the fitting instructions.",
    ],
    product: "LOCTITE 542",
    use: ["Draadafdichting voor fijne metaaldraad", "Sealant for fine metal threads"],
    prepare: [
      "Werk drukloos. Reinig en droog de draad. Breng rondom op de buitendraad aan en laat de eerste gang vrij.",
      "Isolate and depressurize. Clean and dry the threads. Apply around the male thread, leaving the first turn clear.",
    ],
    caution: [
      "Alleen gewone perslucht. Controleer drukklasse en uitharding vóór drukopbouw. Test op lekkage.",
      "Ordinary compressed air only. Verify pressure rating and cure before pressurizing. Leak-test the connection.",
    ],
    source:
      "https://next.henkel-adhesives.com/nl/en/products/industrial-sealants/central-pdp.html/loctite-542/BP000000168433.html",
  },
  {
    id: "stainless",
    label: ["Vreten van RVS-bout vermijden", "Prevent stainless bolt galling"],
    condition: [
      "Montagepasta toegestaan en aanhaalmoment voor gesmeerde draad bekend",
      "Anti-seize allowed and torque for lubricated threads known",
    ],
    fallback: [
      "Vraag de montagewaarde voor het gekozen smeermiddel op. Neem geen droog aanhaalmoment over.",
      "Obtain the torque for the chosen lubricant. Do not reuse a dry torque value.",
    ],
    product: "LOCTITE LB 8009",
    use: ["Metaalvrije anti-vreetpasta", "Metal-free anti-seize paste"],
    prepare: [
      "Reinig de draad. Breng een dunne laag aan op de voorgeschreven contactvlakken.",
      "Clean the threads. Apply a thin film to the specified contact faces.",
    ],
    caution: [
      "Deze pasta borgt de bout niet. Gebruik uitsluitend het aanhaalmoment dat met deze pasta is vastgesteld.",
      "This paste does not lock the bolt. Use only a torque validated with this paste.",
    ],
    source:
      "https://next.henkel-adhesives.com/nl/en/products/industrial-lubricants/central-pdp.html/loctite-lb-8009/BP000000153749.html",
  },
  {
    id: "seal",
    label: ["O-ring monteren", "Install an O-ring"],
    condition: [
      "NBR voor perslucht, mineraalvet toegestaan door de fabrikant",
      "NBR in compressed air, manufacturer allows mineral grease",
    ],
    fallback: [
      "Identificeer eerst het elastomeer en het medium. Controleer de compatibiliteit in de afdichtingstabel vóór het smeren.",
      "Identify the elastomer and medium first. Check the seal compatibility table before lubricating.",
    ],
    product: "Parker O-Lube",
    use: ["Montagevet voor deze NBR-toepassing", "Assembly grease for this NBR application"],
    prepare: [
      "Reinig de groef. Verdeel een dunne film over de ring en monteer zonder verdraaiing.",
      "Clean the groove. Spread a thin film over the ring and install without twisting.",
    ],
    caution: [
      "Bevestig de compatibiliteit met de exacte compound. Neem deze keuze niet over voor EPDM.",
      "Confirm compatibility with the specific compound. Do not extend this selection to EPDM.",
    ],
    source:
      "https://www.parker.com/Literature/O-Ring%20Division%20Literature/ORD%205700.pdf#page=50",
  },
  {
    id: "guide",
    label: ["Lineaire geleiding nasmeren", "Relubricate a linear guide"],
    condition: [
      "THK LM Guide met AFB-LF als voorgeschreven én aanwezig vet",
      "THK LM Guide with AFB-LF both specified and already in use",
    ],
    fallback: [
      "Zoek het type wagen en het aanwezige smeermiddel op in het onderhoudsplan. Meng geen onbekende vetten.",
      "Look up the carriage type and existing lubricant in the maintenance plan. Do not mix unknown greases.",
    ],
    product: "THK AFB-LF",
    detail: {
      url: "https://www.thk.com/us/en/products/lm_guide/precautions/",
      label: ["THK · inlopen na smering", "THK · break-in after lubrication"],
    },
    use: ["Nasmeren met hetzelfde vet", "Replenish with the same grease"],
    prepare: [
      "Zet de machine veilig stil. Reinig het smeerpunt. Gebruik de voorgeschreven hoeveelheid via de smeernippel of smeeropening.",
      "Secure the machine at rest. Clean the lubrication point. Use the specified amount through the grease nipple or lubrication port.",
    ],
    caution: [
      "Na smering kan de weerstand toenemen. Volg de beveiligde inloopprocedure van de machine om het vet te verdelen. Verwijder overtollig vet bij veiliggestelde stilstand.",
      "Resistance can increase after greasing. Follow the machine’s guarded break-in procedure to distribute grease. Wipe off excess only at a safe, isolated standstill.",
    ],
    source: "https://tech.thk.com/upload/tec_data/No.1030-T34667_en_LM_Guide.pdf#page=18",
  },
];

// A deliberately narrow workshop scope, not the products' rated temperature limits.
export const environments: readonly { id: string; label: Copy; note: Copy }[] = [
  {
    id: "normal",
    label: ["Standaard industrie", "General industry"],
    note: [
      "Montage en gebruik bij 15–25 °C. Geen voedselcontact, zuurstofdienst of veiligheidskritische toepassing.",
      "Assembly and service at 15–25 °C. No food contact, oxygen service or safety-critical application.",
    ],
  },
  {
    id: "food",
    label: ["Voeding of hygiënezone", "Food or hygiene area"],
    note: [
      "Controleer de middelenlijst van de locatie en de vereiste toelating voor de contactzone bij de kwaliteitsdienst.",
      "Check the site's approved products and required contact-zone clearance with quality assurance.",
    ],
  },
  {
    id: "other",
    label: ["Anders of onbekend", "Other or unknown"],
    note: [
      "Controleer temperatuur, medium en veiligheidseisen met de fabrikant. Deze kaart geeft hiervoor geen productkeuze.",
      "Check temperature, medium and safety requirements with the manufacturer. This card makes no selection for these conditions.",
    ],
  },
] as const;

export function eligibleProduct(taskId: string, environment: string, match: string) {
  return environment === "normal" && match === "yes"
    ? lockingTasks.find((task) => task.id === taskId)
    : undefined;
}
