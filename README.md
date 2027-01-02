<h1 align="center">Electoral Biometrics</h1>

<p align="center">
  A map and dashboards to find duplicates and possible fraud in a biometric voter register: where the cases are, the
  triage of each one and the quality of the collection. With made-up data.
  <br />
  <a href="https://carloshrabelo.dev/biometria-eleitoral/"><strong>carloshrabelo.dev/biometria-eleitoral</strong></a>
  <br />
  <sub><strong>English</strong> · <a href="README-PT.md">Português</a></sub>
</p>

<p align="center">
  <a href="https://github.com/carloshrabelo/biometria-eleitoral/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/carloshrabelo/biometria-eleitoral/actions/workflows/ci.yml/badge.svg?branch=main" /></a>
  <img alt="Status: prototype" src="https://img.shields.io/badge/status-prototype-orange" />
  <img alt="Made-up data" src="https://img.shields.io/badge/data-made--up-lightgrey" />
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" />
  <img alt="TypeScript 7" src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white" />
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" />
  <img alt="OpenLayers 10" src="https://img.shields.io/badge/OpenLayers-10-1F6B75?logo=openlayers&logoColor=white" />
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" />
  <img alt="React Router 8" src="https://img.shields.io/badge/React_Router-8-CA4245?logo=reactrouter&logoColor=white" />
  <img alt="Zustand 5" src="https://img.shields.io/badge/Zustand-5-443E38" />
  <img alt="i18next pt/en" src="https://img.shields.io/badge/i18next-pt%20%7C%20en-26A69A?logo=i18next&logoColor=white" />
  <img alt="Playwright + axe" src="https://img.shields.io/badge/Playwright-axe-2EAD33?logo=playwright&logoColor=white" />
  <img alt="pnpm 11" src="https://img.shields.io/badge/pnpm-11-F69220?logo=pnpm&logoColor=white" />
  <img alt="Node 24" src="https://img.shields.io/badge/Node-24-5FA04E?logo=nodedotjs&logoColor=white" />
</p>

---

## Screenshots

Made-up data, illustrated faces (DiceBear). Retaken with `pnpm screenshots` (see [Scripts](#scripts)).

### Biometric matching

| Map: Occurrences                                                                                                | Top 10 pluralities                                                                                                     | Heat map, dark theme                                                          |
| --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| ![Map of Brazil with each zone's pie of duplicates and pluralities and the Legend open](docs/images/en/map.png) | ![The 10 zones with the most pluralities numbered on the map, the first the largest point](docs/images/en/map-top.png) | ![Heat map of the occurrences in the dark theme](docs/images/en/map-heat.png) |

| A zone's analysis                                                                                                                                    | A case side by side                                                                            | Summary                                                                                          |
| ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| ![Goiânia with the person's zones numbered and the Analysis with the registrations, illustrated faces and fingerprints](docs/images/en/analysis.png) | ![A case's registrations side by side, with what differs highlighted](docs/images/en/case.png) | ![Summary: cases by failure, priority and similarity in the matches](docs/images/en/summary.png) |

| Cases                                                                         | Ranking                                                                                                      | Fingers                                                                          |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| ![List of cases, from the most to the least urgent](docs/images/en/cases.png) | ![The largest pluralities and the zones with the most cases, with the point map](docs/images/en/ranking.png) | ![Which fingers match in the cases, by failure type](docs/images/en/fingers.png) |

### Biometric quality

| Overview                                                                               | Comparison, dark theme                                                                                   | Collections                                                                                                                             |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| ![Totals, the score histogram and the collection verdicts](docs/images/en/quality.png) | ![Quality by area, from the worst to the best, in the dark theme](docs/images/en/quality-comparison.png) | ![The collections with the face and the ten fingerprints, the pictures filtered by their score](docs/images/en/quality-collections.png) |

### Phone

| Map                                                                       | Analysis                                                                         | Quality, dark theme                                                               |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| ![The map on a phone, with the panel tabs](docs/images/en/mobile-map.png) | ![The Analysis open over the map on a phone](docs/images/en/mobile-analysis.png) | ![The Quality overview on a phone, dark theme](docs/images/en/mobile-quality.png) |

## About

Built with React and OpenLayers. The step-by-step plan for the original system's reference screens is in the
[TODO](TODO.md) (in Portuguese). The dev-docs boilerplate stack for interactive apps: Vite + React 19, TypeScript 7,
Tailwind CSS 4 with the [PuniUI](src/puniui/PUNIUI.md) components, Phosphor Icons, Vitest, Playwright with axe, oxlint,
oxfmt, Knip, Husky, lint-staged and commitlint.

## Context: biometric matching

With made-up data, the app revisits a BI system with maps used by Brazil's Electoral Justice for the **biometric
matching** (the "batimento") of the 2014 re-enrollment, presented by CDS at the Oracle Spatial Summit (BIWA 2016). A
screen-by-screen summary of the talk is in [`docs/referencia-oracle-biwa2016.md`](docs/referencia-oracle-biwa2016.md)
(in Portuguese).

### The problem

Each re-enrolled voter leaves their fingerprints and a photo of their face. The matching compares everyone's
fingerprints against everyone else's to make sure **each voter has a single registration** and to find **signs of
fraud**. In 2014 that was 24 million voters processed (out of 141.8 million), 238.8 million fingerprint images and about
288 trillion comparisons in 60 days, some 400 thousand voters a day.

Biometric processing alone says _that_ there are repeated registrations, not _where_ they are or what to do about them.
According to the people involved, the original system's gain was putting the cases on the map and in dashboards:
seeing the duplicates across the country, in detail, and deciding from there.

### The goals

- **One voter, one registration.**
- **Signs of fraud:** find and locate the registrations of the same person.
- **Follow the re-enrollment:** the quality of the collection and who has to be called again.

### The flow

1. **Call and re-enrollment:** the voter goes to the electoral office and leaves fingerprints and a photo.
2. **Biometric quality check:**
   - fingerprint: detection, minutiae, core, size…;
   - face: obstruction, matrix, alignment, quality…;
   - below the thresholds, the registration needs **re-enrollment** (the voter is called again).
3. **Matching:** each registration's fingerprints against all the others'.
4. **Validation of the repeated registrations:** what the matching groups becomes an **event**, which someone has to
   analyse.

### The terms

| Term (UI in Portuguese)         | What it is                                                                                  |
| ------------------------------- | ------------------------------------------------------------------------------------------- |
| Duplicate (Duplicidade)         | An event with 2 registrations with the same biometrics (the voter has 1 other record).      |
| Plurality (Pluralidade)         | An event with 3 or more registrations with the same biometrics (2 or more other records).   |
| Event, case (Evento, caso)      | A duplicate or a plurality: the group of registrations of the same person.                  |
| Re-enrollment (Recadastramento) | The voter called again because the face, the fingerprint or both fell below the thresholds. |

### How the app covers each part

The app has the original's two modules, apart in the header: **Biometric matching** (the cases of registrations of the
same person) and **Biometric quality** (each registration's collection).

| Module   | Page             | What for                                                                                                                                                                                                       |
| -------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Matching | **Summary**      | The numbers of all cases: by failure type, by priority, the triage progress and the registrations' status.                                                                                                     |
| Matching | **Map**          | **Where** the re-enrollment and the cases are: drill down Brazil › region › state, each municipality's popup, layers, filters and each zone's Analysis.                                                        |
| Matching | **Cases**        | The triage: the list from the most to the least urgent, each case side by side, the decision and the note, and the CSV.                                                                                        |
| Matching | **Ranking**      | The largest pluralities, the cases most spread across states and zones, and the zones with the most cases (the original's "Top Pluralities"), with a point map: the first 10 numbered, a click opens the zone. |
| Matching | **Fingers**      | Which fingers match in the cases and how many per registration, by failure type (the original's "Occurrences by fingerprint" and "Total fingerprints").                                                        |
| Quality  | **Overview**     | The totals, the histogram of the face and fingerprint scores, the verdicts and the NFIQ classes.                                                                                                               |
| Quality  | **Comparison**   | Quality by region, state or zone, from the worst to the best, and chosen areas side by side (the "Comparative Analyses").                                                                                      |
| Quality  | **Exceptions**   | The zones above a re-enrollment limit, where to act first, with the CSV (the "Management by Exception").                                                                                                       |
| Quality  | **Trends**       | Quality over the collection years (the "Quality Biography").                                                                                                                                                   |
| Quality  | **Collections**  | The collections with the face and the ten fingerprints, the (simulated) pictures blurred, faded and washed out by their score.                                                                                 |
| Quality  | **Registration** | Search by name or voter ID and the registration's record: data, the full collection, comparison with the zone and the state, and the case (the "Detail by Registration").                                      |

The Quality region and state filters apply to all its sections. The old `/digitais` address leads to `/qualidade`.

### This project's rules

The source document does not say how to classify an event or in which order to analyse them. These rules are the
app's (`src/domain/cases.ts`), a reading of the failures the system simulates, and may change:

- **Failure type**, comparing each registration with the event's first; the case takes the most serious:
  - same name and same voter ID: **system duplication** (a copy made by the register itself);
  - same name, another voter ID: **re-enrollment** (the person registered again);
  - another name with the same biometrics: **sign of fraud**.
- **False duplicate:** biometrics can group different people. On the case page, the analyst marks the registration,
  which leaves the calculation; a case with no registration left becomes a "false duplicate".
- **Priority:** weighs the failure type (what counts most), the spread across zones, more than one regular registration
  and the event's size. High from a sign of fraud, medium for re-enrollment or a spread copy, low otherwise.
- **Triage:** each case stays pending until the analyst records confirmed fraud, system failure or discarded, with a
  note. For now it stays in the browser (localStorage), with no server.

### What the data lacks

The source has the events (the group, the position, the name, the voter ID, the status and the zone of each
registration), but no biometric score, no NFIQ and no image. The app simulates two different measures, not to be
confused (`src/domain/biometrics.ts`, drawn in `src/mocks/biometrics.ts`):

- **Collection quality**, of each registration (the first one too): the face and the ten fingerprints from 0 to 100,
  with the NFIQ (1 best, 5 worst). By the original's limits (face from 90, fingerprint from 80, at least 6 good
  fingerprints), the collection is within the thresholds or asks for the re-enrollment of the face, the fingerprints or
  both. In Collections and in the Analysis, the sample pictures (the illustrated photo and a drawn fingerprint) go
  through a CSS blur, saturation and opacity filter by their score (`src/quality/qualityFilter.ts`).
- **Similarity to the reference**, from the second registration on: how much the face and each finger look like the
  case's first; a finger from 60 "matched". Consistent with the failure type: the system copy stays near 100, the
  re-enrollment high, and the sign of fraud has matching fingerprints and a face that does not match.

Quality has a module of its own. Similarity is in the map's Analysis (Similarity tab) and in a Summary section; the case
page has rows of both. The zones' face and fingerprint averages come from 99 sample voters covering 58 of the 3,033
zones; the others are drawn, like each registration's biometrics in the Analysis and the (illustrated) photos. The
**collection date** is made up too (2008 to 2024, `collectionDate`): the worst collections lean to the first years,
which gives Trends an improving trend. The per-finger similarity of the Fingers page is the same as the Analysis'.

## Getting started

```sh
nvm use          # Node 24 (.nvmrc)
pnpm install
pnpm dev
```

## Scripts

| Script                             | What it does                                                                                 |
| ---------------------------------- | -------------------------------------------------------------------------------------------- |
| `pnpm dev` / `build` / `preview`   | Dev server, build (with type checking) and preview.                                          |
| `pnpm lint` / `typecheck` / `knip` | Type-aware oxlint, `tsc -b` and unused code or dependencies.                                 |
| `pnpm format` / `format:check`     | oxfmt.                                                                                       |
| `pnpm test` / `test:watch`         | Vitest (units and components, jsdom).                                                        |
| `pnpm e2e`                         | Playwright with axe, light and dark, phone and desktop. `CI=1` runs as on CI.                |
| `pnpm analyze`                     | Build with the bundle size report (`bundle-stats.html`).                                     |
| `pnpm sync:puniui ../puniui`       | Updates the copies of the PuniUI components in `src/puniui`.                                 |
| `pnpm sync:geo`                    | Downloads from IBGE the meshes of regions, states and municipalities.                        |
| `pnpm screenshots [names]`         | Retakes the README screenshots with the app running (`pnpm dev`): `docs/images/en` and `pt`. |

### CI and deploy

CI (`.github/workflows/ci.yml`) runs on each PR and on main: formatting, lint, types, Knip, tests, build and e2e. On
main, when everything passes, the build goes to GitHub Pages, at `https://carloshrabelo.dev/biometria-eleitoral/`.
Pages serves the app under a subpath: the deploy job passes `BASE_PATH=/<repo>/` (Vite's `base` and the routes'
`basename`) and copies `index.html` to `404.html`, so a direct link (`/casos/…`) opens the app.

## Structure

```
docs/                the original system's reference (CDS/Oracle talk, BIWA 2016) and the screenshots (images/)
e2e/                 end-to-end and accessibility tests (all import `fixtures.ts`, which fails on a missing translation)
scripts/             sync-puniui.ts (PuniUI copy), sync-geo.ts and generate-seats.ts (IBGE meshes), screenshots.ts
src/
  router.tsx         the pages: /resumo, /mapa, /casos, /casos/:id, /ranking, /dedos and /qualidade/…
  pages/             the map page (drill-down bar, map and tabbed side panel)
  summary/ cases/ ranking/ fingers/  the Summary, Cases (list and case), Ranking and Fingers pages
  quality/           the Quality module: layout (tabs and filters) and the sections
  api/               the simulated backend (requests with latency) and the hooks
  domain/            domain types and rules: filters, re-enrollment, cases (failure, priority), CSV
  layout/            Header, DrillDownBar, SidePanel (tabs that collapse like a drawer), panels.ts
  lib/               number formatting
  data/              types of the public/data files and the loading by drill-down level
  mocks/             mock data for the panels the data lacks (photos, signatures, the occurrences' biometrics)
  panels/            the content of each tab
  map/               OpenLayers: MapView, area popup, drill down (Brazil › region › state), meshes in geo/
  store/             state (Zustand), each page under its own localStorage key: the map, the triage, the case filters
  puniui/            PuniUI components copied unchanged (do not edit)
  theme/             the app theme (colours and fonts over PuniUI) and light/dark
```

## Theme

PuniUI is the component base and gives the token names (shadcn/ui), but the theme is another: the colours and fonts are
in [`src/theme/theme.css`](src/theme/theme.css), imported after the PuniUI theme. Institutional blue (`#2D3776`) in
place of purple and, for the analyses, red (`#CC3333`, below the thresholds) and green (`#445843`, above), the screens'
colours. Fonts: Manrope and Space Grotesk. Dark theme through the `dark` class on `<html>`.

## Languages

The interface exists in Portuguese and English ([i18next](https://www.i18next.com/) with react-i18next). The initial
language is the browser's (Portuguese for `pt-*`, English for anything else); the PT/EN button in the header switches
and keeps the choice in localStorage (`biometria-eleitoral:language`). `<html lang>`, the page title and the numbers
(`formatNumber`, in `src/lib/format.ts`) follow the language.

The texts are in `src/i18n/locales/<language>/<namespace>.ts`, one namespace per area: `common` (header, layout, shared
labels), `map` (map, panels and layers), `analysis` (Analysis panel), `cases` (Cases), `reports` (Summary, Ranking and
Quality's layout, overview, comparison and collections), `fingers` (Fingers), `exceptions`, `trends` (Trends and the
side-by-side comparison) and `registration` (Registration). Keys are typed: `t('map:…')` only compiles if the key exists
in Portuguese, and the English file must have the same keys (`satisfies Messages<typeof pt>`). The names of Brazil and
its regions are translated (`placeName`, in `src/i18n/places.ts`); states, municipalities and people keep their names.
Unit tests and e2e run in Portuguese; e2e also has an English block (`locale: 'en-US'`).

## Details

### Data: zones and reports by level

The data is in `public/data` (types in `src/data/schema.ts`) and simulates a BI semantic layer (OBIEE): the raw data is
at the electoral zone level, and each drill-down level has a consolidated report, which the app fetches when the level
opens (`useLevelReport`).

| File                       | Content                                                                                     |
| -------------------------- | ------------------------------------------------------------------------------------------- |
| `zones.json`               | The 3,033 zones: municipality, number, point, score averages, re-enrollment and occurrences |
| `levels/country.json`      | Brazil: the total and one row per region                                                    |
| `levels/regions/<id>.json` | The region (IBGE id, 1 to 5): the total and one row per state                               |
| `levels/states/<id>.json`  | The state (IBGE code): the total and one row per electoral zone                             |

Each report row has `reenrollment` (`faceOnly`, `fingerprintOnly`, `both`, `none`: the four re-enrollment groups) and
`duplicates` (`occurrences`, `duplicates`, `pluralities`, `registrations`).

The files are ready-made and fictitious: the voters' names, voter IDs and keys were made up (the voter IDs with valid
check digits). Each level adds up the one below: the state adds its zones, the region its states, Brazil its regions,
and a level's numbers always match the ones below (`src/data/consolidation.ts`, the same sum the app redoes with the
filters). The occurrence groups belong to the zone of their first record; with 2 registrations it is a duplicate, with
3 or more a plurality. The occurrences have no score or photo (the biometrics are drawn and the photo illustrated), and
zones without sample voters have the filters' averages drawn.

### Re-enrollment

The re-enrollment numbers form the `nsdp` (`src/domain/reenrollment.ts`). Each area has four non-overlapping voter
groups (`faceOnly`, `fingerprintOnly`, `both`, `none`), and four indicators come from them, each with one item per area
`{ key, reenroll, keep, total, percent }` (`percent` in percentage points, 2.26 = 2.26%):

| Indicator            | Layer                                | Re-enroll                                                                     |
| -------------------- | ------------------------------------ | ----------------------------------------------------------------------------- |
| `faceOrFingerprint`  | — (no layer)                         | `faceOnly + fingerprintOnly + both` (any problem; the "below the thresholds") |
| `faceAndFingerprint` | Re-enrollment (Face and Fingerprint) | `both`                                                                        |
| `face`               | Re-enrollment (Face only)            | `faceOnly + both`                                                             |
| `fingerprint`        | Re-enrollment (Fingerprint only)     | `fingerprintOnly + both`                                                      |

- At the upper levels, each layer is a choropleth of `percent`: Jenks natural breaks with 5 classes (with up to 5
  areas, one fewer than them), in shades from `#b71c1c`. The legend shows the ranges ("2.26% – 2.80%"), like geostats.
- In a state, each electoral zone is a pie Re-enroll (`#CC3333`) × Keep (`#445843`).
- The numbers come from the level's report: the classes from the rows of the areas below; the pies from the zones'.
- The Occurrences layer (groups of registrations of the same person) starts on, with four displays: Points (each zone
  with occurrences is a pie of duplicates × pluralities, sized by its occurrences, at any level), Clusters (a green
  circle with the zones' occurrences; a click zooms in, at any level), Heat map (each plurality weighs 3 duplicates)
  and Areas (choropleth of the occurrences, Jenks with 3 classes, `#D90000`, `#D96D00`, `#89B000`; in a state, the
  municipalities, each with the sum of its zones). Pies and areas have a tooltip with the numbers. An eye at the right
  of Duplicates and of Pluralities shows or hides each one (at least one stays); in Areas and the heat map both come
  first, without the pie colour, with the classes or the scale below a line.
- The Top 10 pluralities layer (off at first, first in the legend and above every other layer) numbers the level's 10
  zones with the most pluralities, the first the largest point and the tenth the smallest, as points or clusters (a
  cluster shows the ranks). A click on a mark opens its zone in the Analysis, at any level.
- The totals and the popup are the current level's and come from the same groups.

The map (OpenLayers, OpenStreetMap background) shows Brazil by region, with the IBGE meshes. Clicking an area opens the
popup of screen 01 (total voters, below the thresholds, face and fingerprint, from the level's report), which drills up
and down: region › the region's states › the state's municipalities. After the drill down only the level's areas stay;
each level fits its area. In a state, with Occurrences as Areas, clicking a municipality opens the same popup with the
sum of its zones, plus the occurrences (duplicates, pluralities, registrations) and the list of the municipality's
zones that pass the filters, each with Analyse, which opens it in the Analysis tab. The Legend layers are copies of the
current level's shapes, overlaid and painted by the classes, with the legend's visibility and opacity; the same setup
applies to the levels below. The electoral offices only show in a state (legend and map), off at first. Face or
Fingerprint has no layer: it is what the others add up to (the composition Face and Fingerprint and each one alone),
and stays as the "below the thresholds" of the popup, the totals and Exceptions. Occurrences and Re-enrollment (Face
and Fingerprint) start on.

In a state, the state's shape keeps its original fill and the re-enrollment layers copy the electoral zones: each zone
becomes a pie (Re-enroll × Keep, sized by the number to re-enroll). The municipality names and each state's list of
municipalities come from `public/geo/seats.json`, generated from the meshes by `scripts/generate-seats.ts`. Pies and
points follow the Filters panel, which starts restricting nothing. With a filter applied, the tab gets a badge with how
many, and the level's report is redone in the browser with only the zones that pass (`useLevelReport`, with the
consolidation of `src/data/consolidation.ts`): legend, layers, popup and Dashboard show the filtered numbers. In Brazil
and a region, the zones' pies are only shown: the click goes to the area (popup and drill down). In a state, clicking
an office or a zone's pie opens the Analysis tab with it instead of the popup. The drill-down level and the breadcrumb,
like the background, the layers, the filters and the tab, are kept in localStorage (`biometria-eleitoral:map`, store in
`src/store/useApp.ts`), not in the URL: the map page is always `/mapa`. The fit button shows the current level's area;
the zoom-by-area button (magnifier with +) lets you drag a rectangle to zoom to (it turns off afterwards, or on Esc).
The municipality meshes are in `public/geo/municipalities`, one per state, downloaded when the state opens. The bar
below the header has the breadcrumb ("Brazil › Central-West › Goiás", each item clickable). The "Base map" panel swaps
the background through thumbnails: Streets and Humanitarian (OpenStreetMap), Relief (OpenTopoMap), Topographic,
Satellite, Light and Dark (Esri). They are public servers without a key, for development.

The side panel has four tabs (Base map, Legend, Analysis and Dashboard) and, between Legend and Analysis, the Filters
button: since the filters change what the other panels show, they open in a second drawer beside the open panel (on a
phone, over it), closed by the X or Esc. The Analysis shows the chosen zone's occurrence groups (duplicates and
pluralities, with the group id): the registrations of the same person, with illustrated photos (DiceBear "lorelei",
CC0) where only the hair or the glasses change (with the same name as the first, not even that: it is the same person
registered again; a registration of another sex than the first is another picture, with compatible hair), and
Similarity and Signature tabs (one for all registrations; the signature is illustrative, from the name). Before the
name, a tag with the zone's number in the case, in order of appearance. With the Analysis open, the map shows the
person's zones, behind the offices: a pin per zone with that number, the first one pulsing. The data comes from
simulated requests (`src/api`: 250 to 650 ms of latency, `VITE_API_LATENCY` changes it) that apply the filters "on the
server"; each filter change fetches again, with the loading state on screen. Tapping the open tab collapses the panel
like a drawer, leaving only the buttons (on a phone it starts collapsed and opens over the map).

## Finding the elements

The app's components (not PuniUI's) mark the DOM to find each part in DevTools and in tests:

- `data-component`: the component's root, with its name (`AnalysisPanel`, `RegistrationCard`, `AreaPopup`…); every
  component has one, and a unit test fails on any without it;
- `data-part`: a part inside it (`sticky-header`, `pager`, `registrations`, `similarity`, `tab`, `tabpanel`,
  `content`…);
- `data-id` and other state `data-*`: the entity and the state (`data-id` of the registration, case or area,
  `data-level`, `data-open`, `data-active`, `data-position`, `data-pinned`…).

E.g. `document.querySelector('[data-component="RegistrationCard"][data-position="0"]')`.

## Care

- Code, comments, tests and commit messages in English; the interface text lives in the language files
  (`src/i18n/locales`), in Portuguese and English, never straight in the component.
- The `tile.openstreetmap.org` and OpenTopoMap tiles are for development; in production, an own or contracted provider
  (the public servers' usage policy).
- The screens' data includes voters' personal and biometric data: no real data in mocks, tests, screenshots or logs.
  The voters in `public/data/` are fictitious (made-up name, voter ID and key).
