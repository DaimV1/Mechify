# Mechify

Nieuw platform voor mechify.nl: engineeringkennis, CAD-workflows en de volledige bestaande toolkit met originele technische visuals.

## Starten

Node.js 22.18+ (Vercel: 24.x), npm. Geen accounts, backend of environment secrets nodig.

```sh
npm ci
npm run dev
# http://127.0.0.1:8080
npm test
npm run typecheck
npm run lint
npm run build
npm run preview
# http://127.0.0.1:8081
npm run test:e2e
```

`npm run test:e2e` (Playwright, config in `playwright.config.ts`) draait naast `npm test` — het dekt browserwerking die node-tests niet zien: elke live tool laadt zonder consolefouten (desktop + mobiel), taalwissel vertaalt zichtbare tekst, invoerstate blijft in de URL na een reload, ongeldige invoer geeft een nette melding (nooit NaN/Infinity), "kopieer resultaat" zet de volledige tekst incl. bronmetadata op het klembord, axe-scans zonder serieuze/kritieke a11y-bevindingen op elke tool, en schermafbeelding-basislijnen voor de reactieve SVG-technische-schema's in `e2e/__screenshots__/`. Na een bewuste wijziging aan een schema: `npm run test:e2e:update-snapshots`. CI (`.github/workflows/ci.yml`) draait typecheck/lint/tests/build en de volledige Playwright-suite op elke push/PR.

## Structuur

- src/routes: homepage, toolkit, 40 artikelen, CAD-workflows en oorspronkelijke routes.
- src/lib/calculators: rekenlogica voor onder meer aandrijvingen, maatketens, profielen en materiaalkeuze.
- src/lib/toolkit: originele aanvullende rekenlogica van Damianvink.
- src/components/toolkit/schema.tsx: acht oorspronkelijke reactieve SVG-visuals.
- src/lib/tools.ts: 37 tooldefinities, gekoppeld via src/lib/calculator-registry.tsx.
- src/lib/articles.ts: uitbreidbare inhoud.
- src/styles/brand.css: eigen Mechify-identiteit en responsive gedrag.
- src/components/shaft-blueprint.tsx: parametrische asdoorsnede met H7/g6-passing, maatvoering en ondersteuning voor verminderde beweging.
- public/macros: 13 VBA-downloads. SolidWorks DXF blijft buiten de build in cad/quarantine tot de praktijktest op modelkopieën is vastgelegd.
- docs/MIGRATION.md en migration-manifest.json: volledige inventarisatie, verschillen en tests.
- [Toetsregister fase D](docs/phase-d.md) koppelt de 20 eerdere beoordelingen aan de 37 Toolkit-pagina’s. De build controleert ook statische inhoud, sitemap, taalalternatieven en robots.txt.

De originele tool-URL’s blijven bestaan. Oude /toolkit/:slug-links worden met behoud van invoer omgezet. Relevante zoekfilters staan in de URL; favorieten blijven lokaal in de browser.

## Deployment

Bestaande GitHub-repository DaimV1/Mechify en Vercel-project mechify. Build: npm run build; output: dist; Node 24.x. vite.config.mjs is de actieve configuratie (native loader). De build genereert sitemap, robots.txt en routegebonden HTML-metadata voor sociale previews. vercel.json verzorgt de routes.

Geen Secrets of nieuwe betaalde diensten vereist. Macrobestanden hebben per bestand een API-bron, statische reviewdatum en beperking; compilatie en uitvoering in CAD vallen buiten deze tests.

### Feedbackformulier

De formulieren op `/feedback` en `/en/feedback` posten naar `/api/support`. Toolpagina’s sturen
alleen hun vaste tool-ID mee. Inzendingen staan als afzonderlijke JSON-bestanden in de privéstore
`mechify-support` (Vercel → Storage → mechify-support → Browser → support). Er is geen publieke
leesroute. Het formulier vraagt geen e-mailadres en stuurt geen antwoord of melding. Controleer
meldingen, groepeer dubbele meldingen en gebruik alleen geverifieerde bevindingen voor wijzigingen.
De beheerder kan afgehandelde inzendingen die niet meer nodig zijn in de Blob-browser verwijderen.
