# Fase D · toetsregister

De nummers verwijzen naar de beoordelingen van 16 december 2026. De 17 aanvullende pagina’s komen uit de inventaris van 21 december. De sleutel is het stabiele ID in `src/lib/tools.ts`. Elke regel geeft een controlepunt en de afbakening. Dit register beschrijft de testgevallen. Het geeft geen vrijgave voor specifieke constructies.

| 16 dec | ID | Controlepunt en grens |
|---|---|---|
| 01 | drive-power | 1,5 kW bij 1.500 omw/min geeft 9,549 N·m. Controleer de terugrekening en sluit deling door nul uit. |
| 02 | transmission | 1.500 omw/min, 10 N·m, i = 5, η = 90% geeft 300 omw/min, 45 N·m en 157,08 W verlies. Eén trap, positieve efficiëntie. |
| 03 | fit-tolerances | Ø25 H7/h6 geeft 0–34 µm speling. Filter op het volledige interval en bewaak betwiste p6-waarden. |
| 04 | iso-2768 | Gebruik per kenmerk de juiste referentiemaat. Tabellen voor bestaande tekeningen volgens de ingetrokken edities van 1989. |
| 05 | keyways | Spie 8 × 7 bij 22 < d ≤ 30 mm. Controleer beide groefdieptes. |
| 06 | bearing-fits | Beoordeel as en huis afzonderlijk. Interne lagerspeling vereist een eigen controle. |
| 07 | seeger-grooves | Controleer de brondekking per maat. Alleen een ondergrens voor de breedte kan een te brede groef niet uitsluiten. |
| 08 | fasteners | Wrijvingsfactor K is dimensieloos. Controleer de invloed van halvering van K op het geschatte moment. |
| 09 | o-ring-grooves | 3,55 mm bij 20% compressie geeft 2,84 mm gesloten hoogte. Bij 0,10 mm radiale spleet is de groef 2,74 mm diep. |
| 10 | edges | De gekozen K-factor moet in beide uitslagen gelijk zijn. Controleer de gereedschapscombinatie bij de leverancier. |
| 11 | units | Controleer 1e-3 m = 1 mm en −40 °C = −40 °F in beide richtingen. |
| 12 | motor-specification | 100 N bij 1 m/s, Ø100 mm, η = 80%, factor 1,2 geeft 5 N·m op de rol en 150 W ontwerpvermogen. |
| 13 | pneumatic-cylinder | 450 N uit bij 6 bar en η = 90% vraagt minimaal 32,58 mm op twee decimalen. Gebruik voor de retourkracht de werkelijke stangdiameter. |
| 14 | buckling | Bij E = 210.000 N/mm², I = 10.000 mm⁴ en effectieve lengte 1.000 mm volgt 20,726 kN volgens Euler. Controleer elke knikrichting en de elasticiteitsgrens apart. |
| 15 | bolted-joint | 20 kN voorspanning, 2 kN verlies, 10 kN last en krachtverhouding 0,2 geeft 10 kN klemkracht. Controleer ook de montage en voegopening. |
| 16 | bearing-life | Kogellager met C/P = 10 bij 1.000 omw/min geeft 16.666,67 h basislevensduur. Alleen de betrouwbaarheidsfactor toepassen is geen volledige modificatie. |
| 17 | beam-deflection | Vrij opgelegd, 1 kN in het midden, L = 1 m, E = 210 GPa en I = 10⁶ mm⁴ geeft 0,09921 mm. Kleine vervormingen. |
| 18 | shaft-diameter | 50 N·m bij 40 MPa geeft minimaal 18,54 mm op twee decimalen. Zuivere torsie. |
| 19 | cad-resources | Controleer STEP, .stp en DIN471. Bestandsformaten en toegang hangen af van de aanbieder. |
| 20 | macros | Controleer filters en openbaar manifest. Uitvoering in CAD vereist een eigen test op modelkopieën. |

| ID | Aanvullende controle |
|---|---|
| tolerance-stack | 0,3 − 0,1 − 0,2 sluit exact. |
| material-weight | Vergelijk geometrische en opgegeven lijnmassa. |
| threads | Toon de gedekte maten voor snijtappen. |
| profile-selector | Een verdeelde eigenlast W geeft bij een vrij opgelegde balk dezelfde middendoorbuiging als 5W/8 in het midden. De buigspanning gebruikt het werkelijke moment. Controleer kip en sterkte apart. |
| pneumatic-flow | Bij Ø40 mm en stang Ø20 mm is de retourinhoud 75% van de uitgaande slag. Gebruik absolute druk voor vrije lucht. |
| combined-shaft | Toets buiging en torsie statisch. Vraag de toelaatbare spanning bij het berekenen van de diameter. |
| spring | Tien windingen van 3 mm geven circa 30 mm bloklengte bij gesloten geslepen uiteinden. Houd slagreserve aan. |
| weld | 12 kN verdeeld over twee gelijke lassen van 100 mm met keel 4 mm geeft 15 MPa gemiddelde afschuiving. |
| conveyor | Bij 70 kg, 0,5 m/s², weerstand 80 N en Ø100 mm is het trommelkoppel 5,75 N·m tijdens versnellen en 4 N·m continu. Controleer losbreekkoppel apart. |
| thermal-expansion | Bij 1 m, verschil 4 µm/(m·K) en 50 K sluit de spleet 0,2 mm. Controleer beide uiteinden van het temperatuurbereik. |
| measurement | Ø25 H7 bij 25,020 mm en U = 2 µm blijft onbeslist. |
| roughness | 63 µin = 1,6002 µm. Houd Ra en Rz gescheiden. |
| machining | Ø10 mm, vier tanden, 0,05 mm/tand en 3.000 omw/min geeft 600 mm/min. |
| bolt-circle | Normaliseer hoeken zonder X en Y te veranderen. |
| taper | Ø40/20 en lengte 80 mm geeft circa 7,125° halve hoek. |
| thread-id | Controleer de exacte maat 9,525 mm bij 3/8-16 UNC. Meet ook de spoed. |
| bolt-length | Een nieuwe draadmaat vereist bijpassende moer- en ringmaten. |

## Hertest

Draai `npm run build` vóór `npm test` om de statische uitvoer mee te nemen. De build vergelijkt alle gegenereerde routes met sitemap, taalalternatieven, canonieke URL en crawlerinstellingen. De tests in `tests/phase-d-models.test.ts` en `tests/advanced-tools.test.ts` toetsen onder meer vermogensbalans, eigengewicht, druk, laslengte, veerslag en spleetsluiting. Gebruik `npm run test:e2e` voor de gebruikersroutes.
