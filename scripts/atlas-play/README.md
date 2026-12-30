# Atlas Play on Made clear

Published page: `visualizations/atlas-play.html` at https://madeclear.ca/visualizations/atlas-play.html

The checked-in HTML bundles React, Anime.js, icons, country/city data and the map inline. Cloudflare Pages serves it directly with no deployment build step or Sites account. System fonts replace remote web fonts. Country flags (flag-icons, MIT) are bundled as SVG images for reliable display on Windows; country names remain visible. Light/dark mode and reduced-motion controls are included. Private clarity ratings and optional comments use the existing same-origin `/api/feedback` endpoint; the quiz itself needs no runtime API requests. The feedback component lives in `components/page-feedback.tsx` and includes the current question and selected settings as context.

To edit/rebuild (Node 22.13+):

```sh
cd scripts/atlas-play
npm ci
npm test
npm run build
```

Commit source changes and the generated HTML together. Data download links use in-memory Blob URLs. Border-data license and bundled library notices are retained. The approved quiz design is retained as an exception to the physics-page template.

The printed-atlas theme lives in `app/atlas-theme.css`, layered after the original layout styles by `build.mjs`. It uses parchment, sepia outlines, terracotta actions and flat rules instead of elevated panels. Explicit dark-mode tokens in the bundler retain the dark blue background, warm ink and distinct answer feedback. Question logic and source data are independent of this theme.

`components/quiz-help.tsx` provides collapsed instructions for the game modes and all fifteen styles. “Report this question” uses `lib/feedback-context.ts` to freeze the displayed question, entity IDs, settings and player input when clicked; changing rounds does not change a pending report. Reports use the same private feedback endpoint and daily per-page update behaviour. Footer links include About, Contact, Feedback and the implementation-based privacy note at `about.html#feedback-privacy`.

Answer maps fit the actual country outlines or city points. City pinning supports up to 64× zoom, mouse wheel, touch pinch, dragging, a zoom slider and keyboard controls; these controls never reveal the correct location before submission. Full question headings include the measure and subject. Laptop layouts use a compact intro, four controls in one row, shorter cards and sticky answer actions. Mobile controls keep their stacked layout. City ranking uses a three-city podium: first place is the largest population, second the middle, third the smallest. Drag cards onto positions or select a city and tap a position; dragging between occupied positions swaps them. Submission requires three unique valid cities. Feedback and populations appear directly on the podium. Country rankings across all 21 measures use the same three-place podium, with country flags and outlines. First place means the highest numerical value, followed by middle and lowest. Country and city podiums share drag, swap and tap/keyboard controls. After submission, each position shows correctness, true rank and source value; the podium scrolls into view. Insertion rounds use a floating country card and highlighted gap targets.

Country coverage is 89 selected countries; city coverage is worldwide. Difficulty is a numerical heuristic, not measured player performance. Dataset years and limitations remain in the in-game Data panel and documentation below.

---

# Atlas Play
A geography game with fifteen question styles, 21 numerical measures, graded scoring, three game modes and worldwide city questions. See "Game modes, scoring and the 89-country set" at the end for the 13 Nov 2026 changes; where older sections below disagree, that section wins.

## Run and check
- Start: `npm run dev`
- Logic/data checks: `node --experimental-strip-types scripts/check-game.mjs`
- Types: `node node_modules/typescript/bin/tsc --noEmit`

## Difficulty model
Relative gap = `abs(A - B) / max(abs(A), abs(B))`.

For two-country comparisons of population, area and other wide-range measures:
- Hard: gap <=25%.
- Medium: gap >25% and <65%.
- Easy: gap >=65%.

Bounded measures and multi-item questions use within-measure/style thirds from a reproducible seeded bank of 420 eligible sampled questions. Rankings use the closest adjacent gap; insertion uses the closest target-to-anchor gap. Historical questions score gaps between population indices (2000 = 100), while answers compare percentage growth.

City rankings use three different UN country/area entries, meet the selected population threshold, and exclude population gaps below 3%. The default pool has 511 urban areas of at least 1 million people. The advanced pool has 6,172 urban areas of at least 100,000 people, across 180 countries/areas.

Estimates change their stated tolerance by difficulty. World pins accept 700/350/150 km for easy/medium/hard and provide zoom controls. Border rounds are labelled Geography, with no numerical difficulty rating.

These are starting heuristics, not estimates calibrated from player results. City size separately controls obscurity. Numerical guards do not establish statistical significance.

## Data snapshots
| Data | Source and reference period |
|---|---|
| Population, land area, life expectancy, forest, internet use, GDP/person PPP, patents | World Bank 2023; density and patents/million use matching-year denominators |
| Renewable electricity | World Bank 2021, the latest usable common snapshot in this series |
| Alcohol per person aged 15+ | WHO via World Bank 2020; pure alcohol, including abstainers |
| CO₂/person | Global Carbon Budget via OWID 2023; territorial fossil/industry emissions, excluding land-use change |
| HDI | UNDP via OWID 2023 |
| Food energy supply and cattle/person | FAOSTAT via OWID 2023; supply is not food actually eaten; cattle use 2023 population |
| Doctorate attainment | OECD 2024, ages 25-64, both sexes, ISCED 8;29 of 54 quiz countries have observations |
| Fixed/mobile/total internet traffic | ITU via a World Bank public CSV,2024; decimalGB per resident per year, including business traffic |
| Height by sex | NCD-RisC 2016 via OWID; birthcohort 1996, estimated height at age 18 in 2014 |
| Life satisfaction | World Happiness Report 2026;2023-2025 averages and confidence intervals |
| World cities | UN WUP 2025 File 21; midyear 2025 population and population-weighted urban centroids |
| Maps | Natural Earth, public domain |
| Land borders | mledoze/countries, ODbL 1.0; snapshot 7 Nov 2026 |

The source panel contains exact definitions, years, URLs, coverage and attribution. The INSEE French pack remains a labelled legacy reference; current city rounds use UN harmonized urban centres, not city-proper or commuting-area populations. UN city data is CC BY 3.0 IGO, credited to United Nations DESA Population Division.

### Guards and gaps
- Numerical-measure questions compare the same observation year, cohort or period. Language questions use a pinned CLDR release with mixed underlying observation dates. Missing values are excluded, never zero-filled or borrowed from other years.
- Values that tie after display rounding are excluded.
- Happiness comparisons require nonoverlapping reported 95% confidence intervals.
- Doctorate comparisons require reported standard errors and nonoverlapping approximate 95% intervals (`estimate +/-1.96 SE`), plus the precision guard. This is conservative gameplay filtering, not a formal statistical test. Countries without uncertainty remain eligible for estimates.
- Height data is not current average height of the whole population. No uncertainty intervals are available in this export; comparisons require at least 2 cm separation.
- Traffic is per resident per year, not per subscriber or per month. Conversion is 1 EB=1 billionGB, using 2024 population. Total traffic requires both components.
- Time-use data is excluded because the accessible OECD table mixes national survey years.

## Reproduce / refresh manually
Base preparation: `fetch-data.py`, `prepare-data.py`, `fetch-extra.py`, `prepare-extra.py` in `scripts/`.

Expanded preparation: `fetch-core-new.py`, `fetch-lagged.py`, `fetch-food-hdi.py`, `research-unusual.py`, `research-cities-height.py`, then `prepare-expanded-data.py`.

Verify snapshot years and source metadata together before upgrading. Re-fetchable research caches under `data/raw/core-*`, `new-*` and `unusual-*` remain local and ignored. Normalized datasets, source metadata and reproducible scripts are tracked.

Statistics cover 54 selected countries; the city pool is worldwide. Best score and motion preference stay in the browser. Anime.js transitions respect reduced motion. No automatic refresh or cross-device persistence.


## Visual answer context

- **Electricity:** `public/data/visual-context.json` bundles 2021 World Bank WDI renewable, hydro, non-hydro renewable, coal, gas, oil and nuclear shares, including the published WLD aggregate. Country renewable values match the existing quiz snapshot. Country/world renewable bars use a genuine 0–100% scale; fuel rows are shown as reported. These are electricity output shares, not total energy use.
- Some separately published component series do not reconcile to 100%. No rescaling is applied. Other/unallocated is a positive derived residual only when every component is usable. Negative or over-100 component shares are excluded from the chart and retained in `invalidSourceValues`; missing values remain null. No missing/invalid value is converted to zero, and an over-100 sum is explicitly flagged.
- **Height:** the global means are the source's World observations for the same 1996 birth cohort and sex as the quiz (age 18 in 2014). They are not averages of the 54 quiz countries or current whole-population averages. The silhouette follows the estimate slider, then animates to the source height after answering; the world line stays fixed. Disabling motion updates it immediately.
- Animal silhouettes are scale cues. Labrador 60 cm and elephant 310 cm are illustrative shoulder heights within cited ranges; emperor penguin 110 cm is an illustrative standing height; Thoroughbred 162.56 cm is the exact conversion of the source's 16-hand withers reference. Individual sizes vary, and shoulder/withers and standing measurements are distinguished. Each marker has a source link and definition in the chart.
- Renewable answer visuals support every question style and let players switch between countries in the question. Height estimates have the live figure; other height question results have the same world/animal scale with country tabs. Visuals expose source notes and a downloadable context JSON in the Data panel.

Refresh from this directory with `python -X utf8 scripts/fetch-visual-context.py`, then `python -X utf8 scripts/prepare-visual-context.py`. The fetch script reuses files under ignored `data/raw/context-*`; remove a specific cache file when deliberately refreshing that series. Re-run `npm test` and `npm run build`; review source revisions and any new mismatches before committing normalized data and HTML together.


## Result position scales and ratio layout

Numeric results now include linear reference rulers with themed icons, exact values and a histogram showing counts of reference places per equal-width interval. The full range is the default; a labelled zoom option can isolate the question values without changing the underlying data. This is a value-position chart, not a percentile ranking.

Country population uses 1 million to the highest available 2023 World Bank country/economy observation; smaller highlighted countries sit at the left edge with a below-range label. Life expectancy uses 0–100 years with the published 2023 WLD benchmark (not maximum lifespan). Both reference pools include 217 non-missing country/economy observations, filtering regional/income aggregates using World Bank country metadata. Quiz observations are validated against the reference snapshot. Refresh with `python -X utf8 scripts/fetch-reference-scales.py`; files cache under ignored `data/raw/scale-*`.

City population uses the 2025 UN urban-area pool for the selected 1-million/100,000 threshold and keeps its UN source/period separate from country data. Other numeric measures use the available quiz-country pool, explicitly labelled as partial rather than worldwide. Electricity and human height retain their specialised visual contexts. Pin, border and history questions do not receive unrelated numeric-position charts. Download the global population/life reference JSON from the Data panel.

Ratio rounds now use a `round-gap` container; insertion buttons are separately scoped as `.insert-gap`. This prevents the insertion button's fixed height/flex layout from collapsing the ratio question and overlapping the heading. Ratio headings explicitly show the numerator ÷ denominator.

## Language questions (8 November 2026)

Languages asks for the largest estimated number of functional users among three countries. It covers 18 exact language codes in Unicode CLDR 49, joined to the existing quiz countries. First- and second-language users are included; these are locale-planning estimates, not current census totals, native-speaker counts or a test of complete fluency. Source observation years differ. Chinese/script variants are not merged. Missing entries are excluded, never zero-filled.

Counts = territory population × language population percentage / 100, without a literacy multiplier. Entries need at least 100,000 estimated users. The winner must lead the runner-up by at least 15%; displayed ties are excluded. Difficulty uses that relative gap: hard 15–25%, medium >25–<65%, easy ≥65%. These are gameplay thresholds, not confidence intervals. Each tier samples a language uniformly, then one eligible country triple.

The mode appears in mixed trails with All measures selected and has a dedicated Languages selector option. Answer tiles reveal correctness and approximate counts; result bars start at zero. Data definitions, coverage caveats, source links, a JSON download and the full Unicode-3.0 licence are in the Data panel.

Refresh from this directory: `python scripts/fetch-languages.py`, then `node scripts/prepare-languages.mjs`. Both inputs are pinned to CLDR JSON 49.0.0. Check with `node --experimental-strip-types scripts/check-languages.mjs` (also included in `npm test`); rebuild the static page afterwards. Normalized data and licence are tracked in `public/data/`; raw research inputs are ignored.

## Game modes, scoring and the 89-country set (13 November 2026)

**Modes.** Daily trail: ten questions seeded from the device's local date (`seededRandom('atlas-daily-'+date)`), medium, untimed; the first run of the day is the stored result. Classic: ten mixed questions at the chosen difficulty. Survival: three lives, easy for questions 1–4, medium for 5–9, hard after; five correct in a row win back a life, up to three (`lib/survival.ts`). “Try the ones you missed” on the results screen (mode `retry`) replays the missed questions untimed at their original difficulty; it stamps the passport but stores no score. Custom game keeps the measure, style and city-pool selectors. Every non-custom run opens with a population or land-area head-to-head.

**Day streak** (`lib/streak.ts`, `components/day-streak.tsx`). Finished daily trails are saved as local dates in `atlas-days`. One missed day is forgiven and adds nothing to the count; two in a row end the streak. A trail counts for the day it was started. Checked by `scripts/check-streak.mjs`.

**Passport** (`lib/passport.ts`, `components/passport.tsx`). Correct answers stamp quiz countries, saved as country → date in `atlas-passport`. Map windows for each region share one shape so the page does not jump. A new question style needs a rule in `stampsFor`, and a new country must sit inside its region's window; `scripts/check-passport.mjs` tests both.

**Badges** (`lib/badges.ts`, `components/badges.tsx`). One per region plus the world, worked out from the passport, so nothing extra is stored. Adding a country to a region can un-earn a badge.

**Country pages** (`lib/facts.ts`, `components/country-page.tsx`) open from stamped countries in the passport and use only the quiz data. "Stands out for" is limited to neutral measures. Capitals the quiz never asks about are written out in `lib/facts.ts`.

**One region** (`lib/regions.ts`, `components/region-picker.tsx`). `regionData` is the normal data cut down to one region's quiz countries and their cities, so the usual generator, wrong answers included, stays inside it. `regionRounds` plans ten different questions; every second one is about a country without a stamp, while there are any. "Closest value" is left out because preparing it for a region can take half a second on a laptop. Oceania has four quiz countries and uses eight styles. Runs have no best score and can't be sent as a challenge. Checked by `scripts/check-regions.mjs`.

**Review** (`lib/review.ts`, `components/review.tsx`). A question missed in any mode is added to `atlas-review` and comes back after 1, 3 and 7 days, counted from the day it was last answered. Three right answers in a row clear it; a miss starts it over. Second tries don't touch the schedule, and reviews don't touch best scores, streaks or strengths. Questions are saved as ids and rebuilt from the current data, so one whose country or city is gone is dropped. Answers are put in a new order each time. The list holds 60 questions and is not in the progress link. Checked by `scripts/check-review.mjs`.

**Strengths and practice** (`lib/skills.ts`, `components/strengths.tsx`). `atlas-skills` keeps the last 20 right/wrong answers per question style; a style is rated from three answers. Second tries are left out, and so are progress links. `drillRounds` plans ten different questions in one style. Checked, with country pages, by `scripts/check-learning.mjs`.

**First visit.** A browser with no saved play opens straight on question one of a Classic run on easy (`welcome` in `app/page.tsx`). Nothing is saved before an answer. That first game asks only flags, capitals, "Find the country" and two-country questions about population or land area, with no country twice (`FIRST_STYLES` in `lib/plan.ts`, checked by `scripts/check-first.mjs`). "See all game modes" leaves for the start screen. A challenge or progress link still shows its own card first, and someone who quits the first run sees one Play button. `atlas-met` is set after the first finished run or "See all game modes". The first results lead on to "Light up more", a run about countries without a stamp.

**Start screen.** `HomeMap` (`components/passport.tsx`) comes first: the world map with stamped countries lit, and the count. Then the three games: Play (Classic) as the main button, Daily trail, Survival. Review, the day streak and "More ways to play" follow. The settings fold out under Play and the leaderboard under the daily trail; on small phones (up to 360 wide, or a screen up to 700 tall) both move below the games. The map and all three games fit on the full screen at 375 × 812, 375 × 667 and 320 × 568, and so does the first question of a first visit; the page test checks this. A browser's own bars take some of that height. Add new modes under "More ways to play".

**Lit map.** `LitMap` on the results screen lights up the countries stamped in that run, one after another. Countries under `SMALL` km² also get a dot, because their outline can be under a pixel wide on a phone.

**Motion.** A new question is complete within about 0.3 seconds (`components/quiz-motion.tsx`). Keep it there: players see it ten times a run.

**Postcard look.** `app/postcard.css` is the last style layer. `build.mjs` adds it as written, without the colour flip for dark mode, so it sets the tokens for both themes itself; put new look rules there. `Picture` (`components/postcard.tsx`) draws a country's outline over a flat landscape for its region. Everything is drawn in code: no photos or paintings. The Cinzel font is a separate file in `assets/atlas/`, so publish that folder with the page. `scripts/build-font.py` rebuilds it.

**Which country is this?** (`lib/clues.ts`, `components/clue-round.tsx`, `clueRound` in `lib/game.ts`). Three statistics and six countries. Up to three hints add two more numbers, the region with its number of land borders, and the outline; a right answer is then worth 80%, 60% or 40%. The third number is the country's most unusual one among six neutral measures. Wrong options must differ clearly in population or GDP per person. The education clue is average years of schooling (UNDP, 2023), added by `scripts/add-schooling.py`. It is stored outside `metrics`, because a new quiz measure would change every seeded run. It is not part of a first game. `CLUES_FROM` keeps daily trails before 4 January 2027 on the older styles; publish before that day or move it. The leaderboard function now accepts 60 points for a right medium answer, so publish `functions/api/atlas-scores.js` together with the page. Checked by `scripts/check-clues.mjs`.

**Slider numbers.** `formatEstimate` shows a slider's value no finer than its steps. Do not change the digits in `formatValue` for looks: it also decides which questions are too close to ask, so old links would stop matching.

**Feedback form.** Hidden during a run until "Report this question" is used, and shown on the other screens.

**Phone layout.** While playing at 760px or narrower, the two top bars are hidden (✕ leaves the run) and the action bar stays at the bottom. "Check answer" exists only for both map questions and estimates (`needsCheck` in `app/page.tsx`); every other answer is checked as soon as it is chosen, so there the bar appears with "Next question". The page test fails if a button or slider ends up out of reach. Titles carry the question: `extraHelp` holds a line only where the title is not enough.

**Outlines.** `python scripts/build-outlines.py` redraws `shape` for every country from Natural Earth's 1:50m map (public domain; the script names the file to put in `data/raw/`), including nearby islands and leaving out far-off territories. Run it after `add-countries.py`, which draws only rough outlines. Maps keep the coarser `worldPath`, because it matches `world.svg`.

**Page size.** The page is about 655 KB compressed; the page test fails above 700. Cities are packed by `lib/city-pack.js` in their original order, because shared links depend on it (`scripts/check-pack.mjs`). The world map is bundled once and reaches the CSS through `--atlas-world`. Flags come from `public/data/flags.json`; rebuild it with `node scripts/build-flags.mjs` after updating `flag-icons` or adding countries. Import quiz data from `assets.ts`, never `countries.json` directly.

**Missing-country runs** use `roundAbout` in `lib/game.ts`, which builds a question whose right answer stamps one chosen country.

**Page test** (`scripts/check-page.mjs`). `npm run build` finishes by opening the built page in hidden Edge or Chrome and playing it at phone and laptop sizes, in four browsers side by side, in about 40 seconds. The page file is written before the test runs, so a failed test means: do not publish it. Set `BROWSER` to a browser path if none is found. New question styles need a way to be answered in `answerAll`.

**Progress links** (`lib/progress.ts`, `components/progress-link.tsx`). `#progress=` holds stamps, daily days, best scores and the latest daily run, ending in a check code so a cut link is refused. Adding one merges and never removes. Anything new that players would miss belongs in this format; raise `VERSION` if its layout changes and keep reading the old one.

**Find the country** (`lib/find-country.ts`). `countryDistance` measures from the pin to `worldPath`, 0 inside, and treats the map's left and right edges as joined. `worldPath` holds a cut-out for Lesotho inside South Africa. Tolerance is 50 km, or 150 km under 120,000 km². The map is Natural Earth 1:110m, so borders are approximate. Checked by `scripts/check-find.mjs`.

**Seeded runs** (`lib/plan.ts`). Adding a style changes every seeded run, so `FIND_FROM` keeps daily trails before 31 December 2026 on the older styles, and a Classic link is tried with each entry of `PLANS` (a first game, today's styles, the ones before the mystery country, the ones before the map question; quickest first) until its fingerprint matches. `check-find.mjs` holds fingerprints of those older runs. If a later style is added, follow the same pattern.

**Challenge links** (`lib/challenge.ts`). Daily and Classic runs are planned up front from a seed. The link holds the seed, settings, per-question scores and a fingerprint of the questions, all after the `#`. If the data or generator changes, the fingerprint no longer matches and the old link is refused. Survival and custom games have no link. Checked by `scripts/check-challenge.mjs`.

**Link preview.** `node scripts/build-social-card.mjs` redraws `assets/brand/atlas-play-social-1200x630.png` with an installed Edge or Chrome; `build.mjs` adds the tags. The picture is the same for every link, because a challenge sits after the `#` and chat apps never see it.

**Leaderboard** (`components/leaderboard.tsx`, `components/week-board.tsx`, `functions/api/atlas-scores.js`, `migrations/0002_atlas_scores.sql` and `0003_atlas_week.sql` in the repository root). Weekly totals group rows by a key that changes every Monday, so days can be added up within a week and not across weeks. `atlas-posts` keeps two weeks of a browser's own posted scores (`lib/posts.ts`) for its weekly total and yesterday's result. Run migration 0003 before publishing the function that uses it. Daily trail only, first run only, posted by choice. Names are three numbers turned into words by `lib/player-names.ts` (the default), or three initials. Rude initials are refused by a block list kept in the server function. The server recomputes the total and refuses scores the rules cannot produce, but cannot tell a real perfect score from a faked one. `scripts/check-leaderboard.mjs` runs the real function and migration on SQLite.

To try it locally with the server, from the repository root: `wrangler pages dev . --d1 FEEDBACK_DB --binding FEEDBACK_HASH_KEY=local-test-only`, then run the migration on the local database.

**Scoring** (`scoreAnswer`, `awardPoints` in `lib/game.ts`). Points = 100 × difficulty (easy 1, medium 1.5, hard 2) × closeness. Pins and estimates: closeness falls linearly to zero at three times the accepted range. Podiums: 3, 2, 1, 0 correctly ordered pairs give 1, 0.5, 0.2, 0. Insertion one place off gives 0.4. Others are 1 or 0. A correct answer adds 10 per answer already in the streak (max 50) and, with the speed bonus on, up to 50 (full within 5 s, none after 25 s). `grade` keeps the pass/fail meaning used for streaks and lives.

**Question changes.** Ratio options: the four-option window now slides at random, so the answer is not always the second-smallest (checked in `check-game.mjs`). Measure weights are in `metricWeights`. Border exceptions: 31 vetted targets, the exception is a non-neighbour chosen by distance (hard: 3 nearest; medium: 2nd–6th; easy: 6th–13th). Languages: leader needs ≥1 million estimated users. "Then vs now" takes one Compare slot in four in mixed runs. New four-option styles: Flags, Capitals, City to country. Capitals come from the UN file's capital flag; NLD, CHL, IND, PAK, MYS are pinned to one city and AUS, ZAF, BOL, TZA, CIV, LKA are not asked.

**Cities.** `normalizeDataset` shows common English names and keeps the UN spelling in `unName`. `cityPool(data, difficulty, minimum)`: easy keeps each country's largest city plus capitals and 5 million+ cities among its top three; medium the four largest per country; hard the ten largest.

**Countries.** `scripts/add-countries.py` appends 35 countries without changing existing records, using the same sources and years, and prints a per-series comparison against the stored values. All series matched except CO₂ (revised upstream), which was refreshed for every country from the same file. It caches downloads under ignored `data/raw/add-*`. After running it: `python -X utf8 scripts/prepare-visual-context.py`, `node scripts/prepare-languages.mjs`, `npm test`, `npm run build`. Coverage per measure is shown in the Custom game selector and the Data panel. Crimea is excluded from the Russia highlight and is shown for neither country.

**UI.** `app/game-ui.css` holds the start screen, score bar, verdict, results and the 14px minimum text size on the play screen; `build.mjs` appends it after `atlas-theme.css`. `components/choice-round.tsx` renders the four-option styles; `RevealDetails` in `components/extra-rounds.tsx` is the folded "See the data" content.
