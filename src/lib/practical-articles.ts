type Pair = [nl: string, en: string];
const both = ([nl, en]: Pair) => ({ nl, en });
type Guide = {
  slug: string;
  category: string;
  tool: string;
  title: Pair;
  intro: Pair;
  question: Pair;
  basis: Pair;
  source: [label: string, url: string];
  sections: [heading: Pair, text: Pair][];
};

function guide(g: Guide) {
  return {
    ...g,
    reviewedDate: { nl: "18 dec 2026", en: "18 Dec 2026" },
    reviewedDateIso: "2026-12-18",
    time: "2 min",
    title: both(g.title),
    intro: both(g.intro),
    question: both(g.question),
    basis: both(g.basis),
    sections: g.sections.map(([title, text]) => [both(title), both(text)]),
    standards: undefined,
  };
}

export const practicalArticles = [
  guide({
    slug: "vastlager-en-loslager",
    category: "Aandrijftechniek",
    tool: "bearing-fits",
    title: ["Welke lagerpositie legt de as vast?", "Which bearing locates the shaft?"],
    intro: [
      "Laat de aandrijfzijde op zijn plek en geef de andere zijde ruimte om uit te zetten.",
      "Keep the drive end aligned while leaving room for expansion at the opposite end.",
    ],
    question: [
      "Een as loopt vrij bij montage en zwaar na opwarmen. Waar zoek je eerst?",
      "A shaft spins freely on assembly and binds when warm. Where do you start?",
    ],
    basis: [
      "Vast-losopstelling en vrije lineaire uitzetting",
      "Locating and non-locating arrangement with free linear expansion",
    ],
    source: [
      "SKF · Bearing maintenance handbook, p. 34",
      "https://www.skf.com/binaries/pub12/Images/0901d1968013be94-SKF-bearing-maintenance-handbook---10001_1-EN%281%29_tcm_12-463040.pdf#page=34",
    ],
    sections: [
      [
        ["Volg de axiale kracht", "Trace the axial load"],
        [
          "Teken vanaf het tandwiel één pad naar het huis via het vastlager. Controleer in beide richtingen welke schouder of moer de kracht opneemt. Markeer op de andere positie waar de as axiaal kan bewegen.",
          "Trace one path from gear to housing through the locating bearing. Identify the shoulder or nut taking thrust in each direction. Mark where axial travel is possible at the other support.",
        ],
      ],
      [
        ["Begroot de slag", "Budget the travel"],
        [
          "Bij 800 mm tussen de lagers, 40 K opwarming en aangenomen α = 12 µm/(m·K) groeit de as 0,384 mm. Trek de groei van het huis hiervan af en neem montagetoleranties mee.",
          "For an 800 mm span, 40 K rise and assumed α = 12 µm/(m·K), the shaft grows 0.384 mm. Subtract housing growth and account for assembly tolerances.",
        ],
      ],
      [
        ["Controleer het deksel", "Check the end cap"],
        [
          "Een deksel kan de bedoelde schuifruimte blokkeren. Sommige lagers laten intern verplaatsing toe. Controleer slag en passing bij de leverancier voordat je een ring losser past.",
          "An end cap can obstruct the intended movement. Some bearings accommodate displacement internally. Check travel and fit with the supplier before loosening a ring fit.",
        ],
      ],
    ],
  }),
  guide({
    slug: "overhangende-poelie",
    category: "Aandrijftechniek",
    tool: "combined-shaft",
    title: [
      "Hoeveel extra lagerlast veroorzaakt een overhangende poelie?",
      "How much bearing load does an overhung pulley add?",
    ],
    intro: [
      "Met een vrijlichaamsschema vind je het zwaarste lager en het buigmoment bij de asschouder.",
      "A free-body diagram identifies the more heavily loaded bearing and the bending moment at the shaft shoulder.",
    ],
    question: [
      "Kan een riemkracht van 600 N een lager met meer dan 600 N belasten?",
      "Can a 600 N belt resultant impose more than 600 N on a bearing?",
    ],
    basis: ["Statisch evenwicht in één vlak", "Static equilibrium in one plane"],
    source: [
      "Engineering Statics · Internal forces",
      "https://engineeringstatics.org/Chapter_08-internal-forces.html",
    ],
    sections: [
      [
        ["Kies het nulpunt", "Choose the origin"],
        [
          "Zet steun A op 0 mm en B op 200 mm. De resulterende riemkracht werkt omlaag op 250 mm. Bepaal die kracht uit de vectoren van beide riemparten. Het spanningsverschil levert het koppel via de poeliestraal.",
          "Place support A at 0 mm and B at 200 mm. The downward belt resultant acts at 250 mm. Obtain it from both belt tension vectors. The tension difference times pulley radius gives torque.",
        ],
      ],
      [
        ["Neem momenten om A", "Take moments about A"],
        [
          "B levert 600 × 250 / 200 = 750 N omhoog. A levert 150 N omlaag op de as. De as belast de lagers in tegengestelde richting. Bij B bedraagt het buigmoment 600 × 0,05 = 30 N·m.",
          "B reacts upward with 600 × 250 / 200 = 750 N. A acts downward on the shaft with 150 N. The shaft loads each bearing in the opposite direction. At B the bending moment magnitude is 600 × 0.05 = 30 N·m.",
        ],
      ],
      [
        ["Verklein de overhang", "Shorten the overhang"],
        [
          "Bij 25 mm overhang resteert 15 N·m. Combineer dit met het lokale torsiekoppel. Beoordeel wisselende buiging, schouderafronding en spiebaan afzonderlijk.",
          "At 25 mm overhang the moment falls to 15 N·m. Combine this with local shaft torque. Assess cyclic bending, shoulder radius and keyway separately.",
        ],
      ],
    ],
  }),
  guide({
    slug: "sleufgat-bij-uitzetting",
    category: "Machineframes",
    tool: "thermal-expansion",
    title: [
      "Een sleufgat voor twee materialen dimensioneren",
      "Sizing a slot for differential expansion",
    ],
    intro: [
      "Een aluminium strip op een stalen frame vraagt ruimte in de lengterichting.",
      "An aluminium strip on a steel frame needs space to move along its length.",
    ],
    question: [
      "Waar hoort de bout bij montage in het sleufgat te staan?",
      "Where should the bolt sit in the slot during assembly?",
    ],
    basis: [
      "Vrije uitzetting vanaf één vast punt met constante α",
      "Free expansion from one datum at constant α",
    ],
    source: [
      "OpenStax · College Physics 2e, §13.2",
      "https://openstax.org/books/college-physics-2e/pages/13-2-thermal-expansion-of-solids-and-liquids",
    ],
    sections: [
      [
        ["Meet vanaf de fixatie", "Measure from the locating point"],
        [
          "Neem 1,2 m van vast punt tot bout. Reken als voorbeeld met 23 en 12 µm/(m·K) voor strip en frame. Bij dezelfde temperatuurstijging van 50 K is het verschil 11 × 1,2 × 50 = 660 µm.",
          "Take 1.2 m from datum to bolt. Assume 23 and 12 µm/(m·K) for strip and frame. With the same 50 K rise, the difference is 11 × 1.2 × 50 = 660 µm.",
        ],
      ],
      [
        ["Verdeel de vrije lengte", "Allocate clear travel"],
        [
          "Bij 20 K afkoeling vanaf montage is 0,264 mm in de andere richting nodig. Reserveer dus 0,66 en 0,264 mm aan weerszijden van de bout plus positie- en maatafwijkingen.",
          "Cooling by 20 K from assembly requires 0.264 mm in the other direction. Allow 0.66 and 0.264 mm on opposite sides of the bolt plus position and size tolerances.",
        ],
      ],
      [
        ["Controleer de verbinding", "Check the joint"],
        [
          "Teken de bout in beide uiterste standen. Controleer ringdekking en randafstand. Bij hoge klemkracht kan de strip vastzitten door wrijving, ook met voldoende slag.",
          "Draw the bolt at both extremes. Check washer coverage and edge distance. High clamping force can prevent sliding through friction even with sufficient travel.",
        ],
      ],
    ],
  }),
  guide({
    slug: "drukveer-twee-werkpunten",
    category: "Lineaire beweging",
    tool: "spring",
    title: [
      "Een drukveer kiezen met twee werkpunten",
      "Selecting a compression spring from two working points",
    ],
    intro: [
      "Gebruik inbouwlengte en eindlengte om veerconstante en voorspanning te scheiden.",
      "Use installed and end lengths to separate spring rate from preload.",
    ],
    question: [
      "Hoe krijg je 30 N bij 42 mm en 90 N bij 32 mm?",
      "How do you obtain 30 N at 42 mm and 90 N at 32 mm?",
    ],
    basis: [
      "Lineaire drukveer binnen het bruikbare slaggebied",
      "Linear compression spring within its working range",
    ],
    source: [
      "RoyMech · Helical springs",
      "https://www.roymech.co.uk/Useful_Tables/Springs/Springs_helical.html",
    ],
    sections: [
      [
        ["Bereken de helling", "Find the slope"],
        [
          "De kracht stijgt 60 N over 10 mm. Zoek een veer met k = 6 N/mm. De eerste 30 N vragen 5 mm indrukking. De geschatte vrije lengte is dus 42 + 5 = 47 mm.",
          "Force rises by 60 N in 10 mm. Look for k = 6 N/mm. The initial 30 N requires 5 mm compression, giving an estimated free length of 42 + 5 = 47 mm.",
        ],
      ],
      [
        ["Controleer de montageketen", "Check the installation stack"],
        [
          "Een inbouwmaat van 42 ± 0,5 mm geeft bij exacte veergegevens al 27 tot 33 N. Neem daarna de toleranties op vrije lengte en veerconstante mee of vraag krachtgrenzen op beide lengtes.",
          "An installed length of 42 ± 0.5 mm gives 27 to 33 N even with exact spring data. Then include free length and rate tolerances or request force limits at both lengths.",
        ],
      ],
      [
        ["Bekijk de eindstand", "Inspect the end position"],
        [
          "Vergelijk de kortste lengte inclusief overslag met de toegestane minimumlengte. Vraag bij cyclisch gebruik naar levensduur, geleiding en bloklengte.",
          "Compare the shortest length including overtravel with the permitted minimum. For cyclic duty check life, guidance and solid height with the supplier.",
        ],
      ],
    ],
  }),
  guide({
    slug: "lassen-en-nabewerken",
    category: "Machineframes",
    tool: "weld",
    title: [
      "Hoeveel materiaal laat je staan na het lassen?",
      "How much machining stock should remain after welding?",
    ],
    intro: [
      "Controleer of twee lagerblokken nog in één vlak te frezen zijn als het frame kromtrekt.",
      "Check whether two bearing pads can still be milled coplanar after weld distortion.",
    ],
    question: [
      "Is 2 mm overmaat op beide vlakken voldoende?",
      "Is 2 mm of machining stock on both pads enough?",
    ],
    basis: [
      "Geometrische materiaalbalans en lasvervorming",
      "Geometric stock allowance and weld distortion",
    ],
    source: [
      "TWI · Distortion prevention by design",
      "https://www.twi-global.com/technical-knowledge/job-knowledge/distortion-prevention-by-design-034",
    ],
    sections: [
      [
        ["Kies een vaste referentie", "Establish a datum"],
        [
          "Definieer het eindvlak vanaf de functionele onderzijde. Meet na afkoelen en ontspannen de laagste hoeken van de opgelaste platen in hetzelfde assenstelsel.",
          "Dimension the finished plane from the functional base. After cooling and unclamping, measure the lowest corners of the welded pads in the same coordinate system.",
        ],
      ],
      [
        ["Reken met het laagste punt", "Use the lowest point"],
        [
          "Een plaat ligt lokaal 1,6 mm lager dan gepland. Van de 2 mm resteert daar 0,4 mm. Als de bewerker minimaal 0,5 mm verspaning nodig heeft, ontbreekt 0,1 mm.",
          "A pad sits 1.6 mm below its planned position locally. Only 0.4 mm of the original 2 mm remains there. If the machinist needs at least 0.5 mm to clean up, the shortfall is 0.1 mm.",
        ],
      ],
      [
        ["Sluit de meetlus", "Close the measurement loop"],
        [
          "Leg meetpunten en opspanning vast voor de eerste serie. Meet opnieuw na lossen. Bespreek lasvolgorde en symmetrie met de lasser. Een berekening van de lasdoorsnede voorspelt deze kromtrekking niet.",
          "Record measurement points and fixturing for the first batch. Measure again after release. Review weld sequence and symmetry with the welder. A throat area calculation cannot predict this distortion.",
        ],
      ],
    ],
  }),
  guide({
    slug: "koker-op-zijn-kant",
    category: "Machineframes",
    tool: "profile-selector",
    title: [
      "Een rechthoekige koker draaien of dikker maken?",
      "Rotate a rectangular tube or increase wall thickness?",
    ],
    intro: [
      "Vergelijk twee oriëntaties zonder extra gewicht aan het frame toe te voegen.",
      "Compare two orientations without adding mass to a frame.",
    ],
    question: [
      "Wat verandert er als een koker 60 × 30 × 3 mm rechtop staat?",
      "What changes when a 60 × 30 × 3 mm tube stands upright?",
    ],
    basis: [
      "Rechthoekige doorsnede met scherpe hoeken en elastische buiging",
      "Sharp-corner rectangular section and elastic bending",
    ],
    source: [
      "MechaniCalc · Beam deflection tables",
      "https://mechanicalc.com/reference/beam-deflection-tables",
    ],
    sections: [
      [
        ["Teken de buigas", "Draw the bending axis"],
        [
          "Gebruik voor verticale belasting de horizontale zwaartelijn. Trek van b·h³/12 het traagheidsmoment van de lege binnenrechthoek af. De verticale hoogte h telt tot de derde macht mee.",
          "For a vertical load use the horizontal centroidal axis. Subtract the empty inner rectangle’s second moment from b·h³/12. Vertical depth h enters to the third power.",
        ],
      ],
      [
        ["Vergelijk bij gelijke last", "Compare at equal load"],
        [
          "Met 60 mm hoogte volgt 225 072 mm⁴ en met 30 mm hoogte 72 792 mm⁴. De hoge stand geeft bij dezelfde overspanning, oplegging en verticale puntlast ongeveer een derde van de buigdoorbuiging.",
          "With 60 mm depth the result is 225 072 mm⁴ and at 30 mm depth 72 792 mm⁴. For the same span, supports and vertical point load, the taller orientation gives about one third of the bending deflection.",
        ],
      ],
      [
        ["Bekijk ook de dwarsrichting", "Check lateral loading too"],
        [
          "De zwakke richting draait mee. Herhaal de controle voor zijdelingse krachten. Gebruik voor de definitieve berekening fabrikantwaarden inclusief hoekradii en beoordeel verbindingen en lokale indrukking.",
          "The weak direction rotates too. Repeat the check for side loads. For final calculations use catalogue properties including corner radii and assess connections and local indentation.",
        ],
      ],
    ],
  }),
  guide({
    slug: "massa-van-een-montageplaat",
    category: "Machineframes",
    tool: "material-weight",
    title: [
      "Wat weegt de montageplaat na verspanen?",
      "What does the mounting plate weigh after machining?",
    ],
    intro: [
      "Gebruik het verschil tussen bruto en netto massa als controle op het CAD-model.",
      "Use the difference between gross and net mass to check the CAD model.",
    ],
    question: [
      "Hoeveel scheelt een uitsparing van 200 × 100 mm?",
      "How much does a 200 × 100 mm cutout save?",
    ],
    basis: [
      "Massa = dichtheid × volume bij uniforme dichtheid",
      "Mass = density × volume for uniform density",
    ],
    source: [
      "OpenStax · Chemistry, §1.4",
      "https://openstax.org/books/chemistry/pages/1-4-measurements",
    ],
    sections: [
      [
        ["Begin met de volle plaat", "Start with solid stock"],
        [
          "Een plaat van 500 × 300 × 10 mm bevat 0,0015 m³. Bij een aangenomen dichtheid van 7 850 kg/m³ weegt het materiaal 11,775 kg.",
          "A 500 × 300 × 10 mm plate contains 0.0015 m³. At an assumed density of 7 850 kg/m³ the stock has a mass of 11.775 kg.",
        ],
      ],
      [
        ["Trek alleen verwijderd volume af", "Subtract only removed volume"],
        [
          "Een doorgaand rechthoekig gat verwijdert 0,0002 m³ of 1,57 kg. Netto blijft 10,205 kg over. Een 5 mm diepe kamer bespaart de helft. Overlappende gaten tel je één keer.",
          "A rectangular through cut removes 0.0002 m³ or 1.57 kg, leaving 10.205 kg. A 5 mm pocket saves half as much. Count overlapping cuts once.",
        ],
      ],
      [
        ["Vergelijk met CAD", "Compare against CAD"],
        [
          "Controleer bij verschil eerst materiaaldichtheid, onderdrukte bewerkingen en afrondingen. Voor de bewegende massa komen bouten, sensoren en kabelrupsen er nog bij.",
          "If results differ, check density, suppressed features and corner radii first. Include fasteners, sensors and the moving portion of the cable carrier in the moving mass.",
        ],
      ],
    ],
  }),
  guide({
    slug: "tapgat-en-boordiepte",
    category: "Toleranties & assemblage",
    tool: "threads",
    title: [
      "Waarom een blind tapgat extra diepte vraagt",
      "Why a blind tapped hole needs extra depth",
    ],
    intro: [
      "Scheid bruikbare draad, aanloop en boorpunt op de tekening.",
      "Separate usable thread, tap lead and drill point on the drawing.",
    ],
    question: [
      "Past 12 mm volle draad M8 × 1,25 in een gat dat 15 mm diep is?",
      "Will 12 mm of full M8 × 1.25 thread fit in a 15 mm deep hole?",
    ],
    basis: [
      "Snijtap en vereenvoudigde axiale maatketen",
      "Cutting tap and simplified axial dimension chain",
    ],
    source: [
      "Gühring · Common formulas for tapping",
      "https://guhring.com/media/support/Common-Formulas-For-Tapping.pdf",
    ],
    sections: [
      [
        ["Kies eerst de tap", "Choose the tap first"],
        [
          "Voor een snijtap geeft diameter min spoed ongeveer 6,75 mm als startwaarde. Gebruik de boormaat van de gereedschapsleverancier voor materiaal en draadklasse. Een roltap vraagt een andere voorboring.",
          "For a cutting tap, diameter minus pitch gives about 6.75 mm as a starting estimate. Use the tooling supplier’s drill size for the material and thread class. A forming tap requires a different pilot hole.",
        ],
      ],
      [
        ["Tel de onvolledige gangen mee", "Allow for incomplete threads"],
        [
          "Bij drie spoeden aanloop is al 12 + 3 × 1,25 = 15,75 mm nodig, nog zonder spaankamer, inloopafschuining of boorpunt. De beschikbare 15 mm voldoet in dit voorbeeld niet.",
          "With a three-pitch lead you already need 12 + 3 × 1.25 = 15.75 mm before chip clearance, entry chamfer or drill point. The available 15 mm is insufficient in this example.",
        ],
      ],
      [
        ["Leg beide dieptes vast", "Specify both depths"],
        [
          "Geef de vereiste volle draadlengte aan en controleer de resterende bodem tot aan de boorpunt. Toets de draadsterkte apart.",
          "Call out the required full thread length and check the remaining wall below the drill tip. Verify thread strength separately.",
        ],
      ],
    ],
  }),
  guide({
    slug: "transportband-versnellen",
    category: "Aandrijftechniek",
    tool: "conveyor",
    title: [
      "Wat kost een snellere start van de transportband?",
      "What does a faster conveyor start cost in torque?",
    ],
    intro: [
      "Scheid de gemeten loopweerstand van de kracht om de lading op snelheid te brengen.",
      "Separate measured running resistance from the force needed to accelerate the load.",
    ],
    question: [
      "Wat gebeurt er met het trommelkoppel als de aanlooptijd halveert?",
      "What happens to drum torque when the ramp time halves?",
    ],
    basis: [
      "Horizontaal transport en constante versnelling",
      "Horizontal travel at constant acceleration",
    ],
    source: [
      "Oriental Motor · Motor sizing calculations",
      "https://www.orientalmotor.com/technology/motor-sizing-calculations.html",
    ],
    sections: [
      [
        ["Bepaal de uitgangsbelasting", "Establish running load"],
        [
          "Bij 80 N weerstand en 50 mm trommelstraal vraagt stationair transport 4 N·m aan de trommel. Neem een totale bewegende massa van 60 kg.",
          "At 80 N resistance and 50 mm drum radius, steady transport requires 4 N·m at the drum. Assume 60 kg total translating mass.",
        ],
      ],
      [
        ["Vergelijk twee aanlooptijden", "Compare two ramps"],
        [
          "Van stilstand naar 1 m/s in 1 s vraagt 60 N extra, samen 7 N·m. In 0,5 s stijgt de extra kracht tot 120 N en het totaal tot 10 N·m.",
          "Going from rest to 1 m/s in 1 s adds 60 N for a total of 7 N·m. At 0.5 s the extra force rises to 120 N and total torque to 10 N·m.",
        ],
      ],
      [
        ["Controleer de aandrijving", "Check the drive"],
        [
          "Voeg draaiende traagheden en losbreekweerstand toe. Controleer slip en piekkoppel bij de werkelijke reductie. Gebruik de cyclustijden voor de thermische controle.",
          "Include rotating inertia and breakaway resistance. Check slip and peak torque at the actual reduction ratio. Use the duty cycle to assess heating.",
        ],
      ],
    ],
  }),
  guide({
    slug: "twee-paspennen-een-sleuf",
    category: "Toleranties & assemblage",
    tool: "tolerance-stack",
    title: [
      "Wanneer helpt een sleuf bij twee paspennen?",
      "When does a slot help a two-pin fixture?",
    ],
    intro: [
      "Laat één pen de positie bepalen en de andere de verdraaiing beperken.",
      "Use one pin to locate a part and the second to control rotation.",
    ],
    question: [
      "Waarom past de tweede pen soms niet terwijl beide diameters kloppen?",
      "Why can the second pin jam even when both diameters are correct?",
    ],
    basis: [
      "Eendimensionale grensmaten langs de hartlijn",
      "One-dimensional limits along the centre line",
    ],
    source: ["MITcalc · Tolerance analysis", "https://www.mitcalc.com/en/pr_tanalysis.htm"],
    sections: [
      [
        ["Vergelijk de hartafstanden", "Compare centre distances"],
        [
          "Het penpatroon meet 100 ± 0,05 mm en het gatenpatroon 100 ± 0,08 mm. In het uiterste geval verschillen de afstanden 0,13 mm.",
          "The pin spacing is 100 ± 0.05 mm and the hole spacing 100 ± 0.08 mm. At opposite limits the mismatch reaches 0.13 mm.",
        ],
      ],
      [
        ["Leg de sleuf in de juiste richting", "Orient the slot"],
        [
          "Bij een vast gecentreerde eerste pen vraagt de tweede minstens 0,13 mm ruimte aan beide uiteinden. Voor een pen van maximaal 8 mm volgt minimaal 8,26 mm totale sleuflengte vóór extra montagespeling.",
          "With the first pin fixed centrally, the second needs at least 0.13 mm clearance at either end. For an 8 mm maximum pin, minimum overall slot length is 8.26 mm before assembly allowance.",
        ],
      ],
      [
        ["Controleer verdraaiing", "Check rotation"],
        [
          "De sleufbreedte bepaalt mede de hoekspeling. Neem dwarsafwijkingen, penhelling, temperatuur en speling bij de eerste pen apart mee.",
          "Slot width contributes to rotational play. Check transverse errors, pin inclination, temperature and play at the first pin separately.",
        ],
      ],
    ],
  }),
  guide({
    slug: "cilinder-uitgaand-smoren",
    category: "Pneumatiek",
    tool: "pneumatic-flow",
    title: ["Welke smoring regelt de uitgaande slag?", "Which flow control sets extension speed?"],
    intro: [
      "Volg bij een dubbelwerkende cilinder de lucht die de stangkamer verlaat.",
      "Trace the air leaving the rod chamber of a double-acting cylinder.",
    ],
    question: [
      "Waarom verandert de ingaande snelheid als je de verkeerde regelaar verstelt?",
      "Why does retraction speed change when you adjust the wrong control?",
    ],
    basis: [
      "Uitlaatsmoring en verdrongen kamervolume",
      "Meter-out control and swept chamber volume",
    ],
    source: [
      "Festo · One-way flow control valves, p. 3",
      "https://www.festo.com/media/catalog/214832_documentation.pdf#page=3",
    ],
    sections: [
      [
        ["Volg de terugslagklep", "Trace the check valve"],
        [
          "Bij uitlaatsmoring stroomt lucht vrij naar de kamer en gedoseerd terug naar het ventiel. Bij uitschuiven verlaat lucht de stangzijde. Controleer de vrije richting op het symbool.",
          "With meter-out control, air flows freely into the chamber and through a restriction on its return to the valve. During extension air exits the rod side. Check free flow on the symbol.",
        ],
      ],
      [
        ["Bereken de volumestroom", "Calculate displacement flow"],
        [
          "Bij Ø40/16 mm is het ringoppervlak circa 1 056 mm². Bij 200 mm/s neemt het kamervolume af met 12,67 l/min. Voor normaaldebiet zijn ook absolute druk en temperatuur nodig.",
          "For a 40 mm bore and 16 mm rod the annular area is about 1 056 mm². At 200 mm/s chamber volume decreases by 12.67 L/min. Normalised flow also requires absolute pressure and temperature.",
        ],
      ],
      [
        ["Meet onder belasting", "Measure under load"],
        [
          "Tegendruk vermindert de beschikbare kracht. Vergelijk beide kamerdrukken tijdens de slag en onderscheid einddemping van de snelheid halverwege.",
          "Back pressure reduces available force. Compare both chamber pressures during travel and distinguish end cushioning from mid-stroke speed.",
        ],
      ],
    ],
  }),
  guide({
    slug: "vijf-drie-middenstand",
    category: "Pneumatiek",
    tool: "pneumatic-cylinder",
    title: [
      "Van 5/2 naar 5/3 — wat gebeurt er in de middenstand?",
      "Changing from 5/2 to 5/3 — what happens at centre?",
    ],
    intro: [
      "Lees eerst de poortverbindingen en bereken daarna de kracht op de zuiger.",
      "Read the port connections first, then calculate the force on the piston.",
    ],
    question: [
      "Blijft een cilinder staan als beide kamers op dezelfde druk staan?",
      "Will a cylinder stay still with both chambers at equal pressure?",
    ],
    basis: ["Ventielsymbolen en statische drukbalans", "Valve symbols and static pressure balance"],
    source: [
      "Festo · VSNC, 2025, p. 29",
      "https://ftp.festo.com/Public/PNEUMATIC/SOFTWARE_SERVICE/Documentation/2025/EN/VSNC_EN.PDF#page=29",
    ],
    sections: [
      [
        ["Lees het middelste vak", "Read the centre square"],
        [
          "Een 5/2 heeft twee standen. Bij een 5/3 kunnen in de middenstand beide werkpoorten afgesloten, ontlucht of gevoed zijn. Controleer ook hoe het specifieke ventiel terugkeert bij spanningsverlies.",
          "A 5/2 valve has two positions. A 5/3 centre can block, exhaust or supply both working ports. Check how the specific valve responds to loss of electrical power.",
        ],
      ],
      [
        ["Vergelijk de oppervlakken", "Compare areas"],
        [
          "Bij gelijke overdruk aan beide zijden blijft bij één stang het stangoppervlak als verschil over. Voor Ø20 mm stang en 6 bar is de netto drukkracht 0,6 × π × 20² / 4 ≈ 188 N uitgaand, vóór wrijving en externe last.",
          "At equal gauge pressures on a single-rod cylinder, the area difference equals the rod area. A 20 mm rod at 6 bar gives 0.6 × π × 20² / 4 ≈ 188 N outward before friction and external loads.",
        ],
      ],
      [
        ["Beoordeel stilstand apart", "Assess holding separately"],
        [
          "Bij gesloten poorten blijven luchtveerwerking en lekkage mogelijk. Leid uit de middenstand geen veilige lastborging af. Laat de veiligheidsfunctie afzonderlijk beoordelen.",
          "With blocked ports, air remains compressible and leakage is possible. Centre position alone cannot establish safe load holding. Assess the safety function separately.",
        ],
      ],
    ],
  }),
  guide({
    slug: "cilinder-te-traag",
    category: "Pneumatiek",
    tool: "pneumatic-flow",
    title: ["Waarom haalt de cilinder zijn snelheid niet?", "Why is the cylinder too slow?"],
    intro: [
      "Vergelijk de druk bij de cilinder tijdens de slag met de druk bij het ventiel.",
      "Compare pressure during travel at the cylinder and at the valve.",
    ],
    question: [
      "De regelaar staat op 6 bar. Hoeveel kracht blijft er onderweg over?",
      "The regulator reads 6 bar. How much thrust remains in motion?",
    ],
    basis: [
      "Drukverschil en effectieve zuigeroppervlakken",
      "Pressure forces on effective piston areas",
    ],
    source: [
      "OpenStax · College Physics 2e, §11.3",
      "https://openstax.org/books/college-physics-2e/pages/11-3-pressure",
    ],
    sections: [
      [
        ["Meet beide kamers", "Measure both chambers"],
        [
          "Registreer gelijktijdig de overdruk aan beide poorten, de positie en de tijd. Kies een meetpunt midden in de slag, buiten de einddemping.",
          "Log gauge pressures at both ports together with position and time. Choose a mid-stroke sample outside the cushioning zone.",
        ],
      ],
      [
        ["Bereken de netto drukkracht", "Find net pressure force"],
        [
          "Bij Ø40/16 mm, 5 bar aan de volle zijde en 2 bar aan de stangzijde volgt 0,5 × 1 257 − 0,2 × 1 056 ≈ 417 N uitgaand. Wrijving en belasting gaan hier nog vanaf.",
          "At 40/16 mm bore/rod, 5 bar on the cap side and 2 bar on the rod side give 0.5 × 1 257 − 0.2 × 1 056 ≈ 417 N outward. Deduct friction and load separately.",
        ],
      ],
      [
        ["Lokaliseer het drukverlies", "Locate the restriction"],
        [
          "Vergelijk met de druk vóór het ventiel tijdens dezelfde beweging. Onderzoek bij hoge tegendruk de uitlaatsmoring en geluiddemper. Eén momentopname voorspelt de slagtijd niet.",
          "Compare the valve inlet pressure over the same movement. For high back pressure inspect the exhaust restriction and silencer. A single sample cannot predict stroke time.",
        ],
      ],
    ],
  }),
  guide({
    slug: "gelijktijdige-cilinders",
    category: "Pneumatiek",
    tool: "pneumatic-flow",
    title: ["Luchtverbruik per minuut of piekdebiet?", "Minute consumption or peak flow?"],
    intro: [
      "Twee cilinders kunnen dezelfde hoeveelheid lucht per cyclus gebruiken en toch een andere toevoer vragen.",
      "Two cylinders can use the same air per cycle yet place different demands on the supply.",
    ],
    question: [
      "Helpt het om de tweede slag 300 ms later te starten?",
      "Would delaying the second stroke by 300 ms help?",
    ],
    basis: [
      "Volumebalans bij dezelfde referentiecondities",
      "Volume balance at identical reference conditions",
    ],
    source: [
      "OpenStax · Ideal gas model",
      "https://openstax.org/books/university-physics-volume-2/pages/2-1-molecular-model-of-an-ideal-gas",
    ],
    sections: [
      [
        ["Zet de slagen op een tijdlijn", "Plot a timeline"],
        [
          "Neem twee uitgaande slagen van elk 0,25 s met elk 1,5 liter vrije lucht. Gebruik voor alle volumes dezelfde referentiedruk en temperatuur.",
          "Assume two extension strokes of 0.25 s each, each using 1.5 litres of free air. Use the same reference pressure and temperature throughout.",
        ],
      ],
      [
        ["Vergelijk de overlap", "Compare overlap"],
        [
          "Per slag is de gemiddelde vraag 1,5 / 0,25 × 60 = 360 l/min. Bij gelijktijdig starten wordt dat samen 720 l/min. Met 300 ms verschil overlappen deze slagen niet.",
          "Average demand during one stroke is 1.5 / 0.25 × 60 = 360 L/min. Starting together gives 720 L/min combined. A 300 ms delay removes overlap between these strokes.",
        ],
      ],
      [
        ["Controleer de hele cyclus", "Check the entire cycle"],
        [
          "Het verbruik per cyclus blijft gelijk. Voeg de retourbewegingen en overige verbruikers toe. Meet voor ventielselectie ook de drukval en werkelijke piek, die boven het slaggemiddelde kan liggen.",
          "Consumption per cycle stays constant. Add return strokes and other users. For valve selection measure pressure drop and actual peak flow, which can exceed the stroke average.",
        ],
      ],
    ],
  }),
  guide({
    slug: "vacuumpad-effectief-oppervlak",
    category: "Pneumatiek",
    tool: "units",
    title: [
      "Hoeveel kracht levert een vacuümzuignap werkelijk?",
      "How much force can a suction cup develop?",
    ],
    intro: [
      "Vergelijk de geometrische oppervlakte met de effectieve oppervlakte uit de catalogus.",
      "Compare geometric area with the effective area in the catalogue.",
    ],
    question: [
      "Waarom geeft de catalogus een lagere kracht dan de buitenmaat doet vermoeden?",
      "Why is catalogue force lower than the outside diameter suggests?",
    ],
    basis: [
      "Ideale normaalkracht bij een gegeven drukverschil",
      "Ideal normal force at a specified pressure difference",
    ],
    source: [
      "Schmalz · Vacuum suction cups",
      "https://www.schmalz.com/en/support/know-how/vacuum-knowledge/the-vacuum-system-and-its-components/vacuum-suction-cups",
    ],
    sections: [
      [
        ["Gebruik de effectieve diameter", "Use the effective diameter"],
        [
          "Neem als voorbeeld een buitenmaat van 50 mm en een effectief afgedichte cirkel van 44 mm. Dan is slechts (44/50)² ≈ 77% van het veronderstelde oppervlak actief.",
          "For a 50 mm outside diameter and a 44 mm effective sealed circle, only (44/50)² ≈ 77% of the assumed area is active.",
        ],
      ],
      [
        ["Meet het drukverschil", "Measure differential pressure"],
        [
          "Bij 60 kPa drukverschil volgt 0,060 N/mm² × π × 44² / 4 ≈ 91 N loodrecht op het oppervlak. Gebruik het vacuüm aan de nap tijdens de beweging.",
          "At 60 kPa differential pressure, 0.060 N/mm² × π × 44² / 4 ≈ 91 N acts normal to the surface. Use vacuum at the cup during motion.",
        ],
      ],
      [
        ["Onderscheid kracht en draaglast", "Separate force from payload"],
        [
          "Deze ideale kracht is geen veilige hijslast. Beoordeel lekkage, versnelling, dwarskracht, kantelmoment, vacuümverlies en voorgeschreven veiligheidsmarges met de fabrikant.",
          "This ideal force is not a safe working load. Assess leakage, acceleration, shear, overturning moment, vacuum failure and required safety margins with the manufacturer.",
        ],
      ],
    ],
  }),
  guide({
    slug: "inventor-multibody-of-assembly",
    category: "CAD-workflows",
    tool: "cad-resources",
    title: ["Inventor — multibody of samenstelling?", "Inventor — multi-body part or assembly?"],
    intro: [
      "Kies de modelstructuur op basis van gedeelde geometrie, beweging en revisies.",
      "Choose the model structure from shared geometry, motion and revision needs.",
    ],
    question: [
      "Hoe houd je twee lagerplaten uitgelijnd als de framebreedte verandert?",
      "How do you keep two bearing plates aligned when frame width changes?",
    ],
    basis: ["Ontwerpmethode met gedeelde referenties", "Design method using shared references"],
    source: [
      "Autodesk Inventor 2025 · Multi-body parts",
      "https://help.autodesk.com/cloudhelp/2025/ENU/Inventor-Help/files/GUID-4112C0EC-F86B-4A40-9A6E-9C35402FE27C.htm",
    ],
    sections: [
      [
        ["Deel alleen functionele maten", "Share functional dimensions only"],
        [
          "Leg de hartlijn en plaatposities vast in één basisschets. Maak de platen als aparte bodies. Geef lokale afrondingen en gaten een eigenaar per onderdeel.",
          "Define the axis and plate positions in one master sketch. Create separate plate bodies. Assign ownership of local fillets and holes to each part.",
        ],
      ],
      [
        ["Test een breedtewijziging", "Test a width change"],
        [
          "Bij symmetrische groei van 600 naar 680 mm verschuift elke plaat 40 mm naar buiten. Controleer in doorsnede dat beide lagerharten op dezelfde as blijven.",
          "A symmetric increase from 600 to 680 mm moves each plate outward by 40 mm. Check in section that both bearing centres remain coaxial.",
        ],
      ],
      [
        ["Geef onderdelen vrij", "Release parts"],
        [
          "Gebruik een samenstelling voor onderlinge beweging en afzonderlijke stuklijstposities. Controleer na afleiden van de bodies de koppelingen, artikelnummers en tekeningen bij een tweede wijziging.",
          "Use an assembly for relative motion and separate bill-of-materials entries. After deriving parts from bodies, check links, part numbers and drawings with a second change.",
        ],
      ],
    ],
  }),
  guide({
    slug: "step-export-controleren",
    category: "CAD-workflows",
    tool: "macros",
    title: [
      "Een STEP-export controleren vóór verzending",
      "Checking a STEP export before delivery",
    ],
    intro: [
      "Open de export in een schoon document en meet een herkenbaar kenmerk terug.",
      "Reopen the export in a clean document and measure a recognisable feature.",
    ],
    question: [
      "Hoe ontdek je een schaalfout zonder de hele samenstelling na te meten?",
      "How can you catch a scale error without measuring every component?",
    ],
    basis: ["Terugleesproef met referentiematen", "Round-trip test with reference dimensions"],
    source: [
      "Autodesk Inventor 2025 · Export options",
      "https://help.autodesk.com/cloudhelp/2025/ENU/Inventor-Help/files/GUID-68FCAD0E-93BD-4D90-B9FE-9CF82AA4E64D.htm",
    ],
    sections: [
      [
        ["Kies twee meetpunten", "Pick two checks"],
        [
          "Noteer buitenlengte en boring van de vrijgegeven variant, bijvoorbeeld 254 mm en Ø25,4 mm. Leg ook het aantal verwachte vaste lichamen vast.",
          "Record overall length and bore of the released variant, for example 254 mm and Ø25.4 mm. Record the expected number of solids too.",
        ],
      ],
      [
        ["Vergelijk in dezelfde eenheid", "Compare in one unit"],
        [
          "Meet je na import 10 mm en Ø1 mm, dan verschillen beide maten met factor 25,4. Controleer de eenheden aan beide kanten voordat je het model handmatig schaalt.",
          "If the imported dimensions read 10 mm and Ø1 mm, both differ by a factor of 25.4. Check units at both ends before manually scaling the model.",
        ],
      ],
      [
        ["Controleer de inhoud", "Check the contents"],
        [
          "Bekijk doorsneden op ontbrekende bodies en open oppervlakken. Twee kloppende maten bewijzen geen volledige overdracht van toleranties, kleuren of productstructuur.",
          "Inspect sections for missing bodies and open surfaces. Two matching dimensions cannot establish full transfer of tolerances, colours or product structure.",
        ],
      ],
    ],
  }),
  guide({
    slug: "dxf-uitslag-controleren",
    category: "CAD-workflows",
    tool: "macros",
    title: ["Een plaatuitslag als DXF vrijgeven", "Releasing a sheet-metal flat pattern as DXF"],
    intro: [
      "Controleer snijlijnen, buiglijnen en schaal voordat het bestand naar de lasersnijder gaat.",
      "Check cut paths, bend lines and scale before sending a file for laser cutting.",
    ],
    question: [
      "Hoe voorkom je dat een buiglijn als snijlijn wordt gelezen?",
      "How can you prevent a bend line being interpreted as a cut?",
    ],
    basis: ["Controle van lagen en gesloten contouren", "Layer and closed-contour inspection"],
    source: [
      "Autodesk Inventor · Export flat pattern",
      "https://help.autodesk.com/cloudhelp/2014/ENU/Inventor/files/GUID-35CE5947-6387-47AB-933C-ED9C92CFB778.htm",
    ],
    sections: [
      [
        ["Spreek lagen af", "Agree on layers"],
        [
          "Vraag welke lagen de leverancier snijdt, markeert of negeert. Exporteer vanuit de uitslag en controleer de laagtoewijzing in de gebruikte softwareversie.",
          "Ask which layers the supplier cuts, marks or ignores. Export from the flat pattern and check layer mapping in the software version in use.",
        ],
      ],
      [
        ["Tel de contouren", "Count contours"],
        [
          "Een rechthoekige plaat met vier gaten en twee buiglijnen vraagt vijf gesloten snijcontouren. Toon uitsluitend de snijlagen. Beide buiglijnen moeten verdwijnen.",
          "A rectangular plate with four holes and two bend lines requires five closed cutting contours. Display only the cutting layers. Both bend lines should disappear.",
        ],
      ],
      [
        ["Meet de export", "Measure the export"],
        [
          "Controleer een bekende gatafstand op schaal 1:1, dubbele lijnen en open einden. Vergelijk de uitslaglengte apart met de buiggegevens van de leverancier.",
          "Check a known hole spacing at 1:1 scale, duplicate lines and open ends. Check flat length separately against the supplier’s forming data.",
        ],
      ],
    ],
  }),
  guide({
    slug: "batch-pdf-bestandsnamen",
    category: "CAD-workflows",
    tool: "macros",
    title: [
      "Dubbele bestandsnamen bij batch-PDF voorkomen",
      "Preventing filename collisions in a PDF batch",
    ],
    intro: [
      "Stel de volledige lijst met doelpaden op voordat de eerste tekening wordt geëxporteerd.",
      "Build the full list of destination paths before exporting the first drawing.",
    ],
    question: [
      "Wat gebeurt er als zowel A.idw als A.dwg in dezelfde uitvoermap belandt?",
      "What happens when A.idw and A.dwg share an output directory?",
    ],
    basis: [
      "Bestandspaden en exportcontrole op kopieën",
      "File paths and export checks using copies",
    ],
    source: [
      "Autodesk Inventor API 2025 · Export to PDF",
      "https://help.autodesk.com/cloudhelp/2025/ENU/Inventor-API/files/TranslatorAddIn6_Sample.htm",
    ],
    sections: [
      [
        ["Groepeer op doelpad", "Group by target path"],
        [
          "Met alleen de basisnaam leveren A.idw, A.dwg en B.idw 3 bronnen en 2 doelen op. Groepeer volgens de naamregels van het doelbestandssysteem en controleer bestaande bestanden.",
          "Using stems alone, A.idw, A.dwg and B.idw produce 3 sources and 2 targets. Group according to the destination filesystem’s naming rules and check existing files.",
        ],
      ],
      [
        ["Test een conflict", "Test a collision"],
        [
          "Verwacht bij een lege testmap twee overgeslagen A-bestanden en één uitvoer B.pdf. Herhaal met een bestaande B.pdf en controleer dat deze ongewijzigd blijft.",
          "In an empty test folder expect both A files to be skipped and one output B.pdf. Repeat with an existing B.pdf and verify that it remains unchanged.",
        ],
      ],
      [
        ["Controleer de inhoud", "Review the output"],
        [
          "Vergelijk het log met de bronlijst, inclusief waarschuwingen. Controleer bladenaantal, revisie en leesbaarheid. Voer deze proef uit op kopieën in de beoogde CAD-versie.",
          "Reconcile the log with the source list, including warnings. Check sheet count, revision and legibility. Run this trial on copies in the intended CAD release.",
        ],
      ],
    ],
  }),
];
