# Official trade data acquisition protocol — Indonesia export panel

Version 1.0 | Research preparation only | 2 January 2027

## Verified source catalogue

### A. BPS — Indonesia Foreign Trade Statistics: Exports 2025
- Landing page: https://www.bps.go.id/en/publication/2026/08/10/556d446e35c86054cb33739f/statistik-perdagangan-luar-negeri-indonesia-ekspor-2025.html
- Publication catalogue number: 8202026; publication number 06100.26022.
- Release date: 10 August 2026; revision date: 13 August 2026.
- Coverage and dimensions described by BPS: commodity, destination country, economic grouping, loading port and province of origin; net weight (kg) and FOB value (US dollars).
- Classification: HS 2022.
- Primary compilation sources described by BPS: Goods Export Declaration (PEB) from DJBC, PT Pos Indonesia export reports, and BPS enumeration at Indonesian sea borders.
- Research use: main source candidate for 2025 cross-sectional or annual observations. Download the publication and extract tables with table number/page recorded. Do not assume every cross-tabulation is jointly available until the actual tables are inspected.

### B. BPS — Exports by Province of Origin of Goods 2024
- Landing page: https://www.bps.go.id/en/publication/2025/10/07/023454770c0181db62641ec4/ekspor-indonesia-menurut-provinsi-asal-barang-2024.html
- Catalogue number: 8202029; publication number 06100.25037.
- Release date: 7 October 2025.
- Described coverage: 38 provinces, sectors, commodity groups, commodities, main destination countries, net weight and FOB USD for 2023–2024.
- Research use: province-level crosswalk and 2023–2024 validation; check detailed tables for exact joint dimensionality and HS nomenclature before combining with other years.

### C. BPS National Export–Import Data Navigator
- URL: https://www.bps.go.id/en/exim
- Navigator dimensions shown: export/import, aggregation, HS type, year, HS code, port of destination, country/territory/entity and month. BPS warns that broad selections can be computationally demanding.
- Research use: retrieve controlled national/commodity/partner extracts; this interface alone should not be assumed to provide the province-origin × HS × partner joint cube.

### D. Ministry of Trade — Satu Data Perdagangan
- Catalogue: https://satudata.kemendag.go.id/data-informasi
- Example partner export page: https://satudata.kemendag.go.id/data-informasi/perdagangan-luar-negeri/ekspor-non-migas-negara
- Available catalogue dimensions include partner, HS2, commodity, destination, province, district, loading port, sector and area. Some pages show annual series and revised values.
- Research use: cross-validation and supplementary series only. Record BPS as underlying source where the Ministry explicitly says it processes BPS data; do not treat the two as independent observations.

## Critical dimensionality warning
A province × HS × destination × year panel is only constructible when the source provides the joint cross-tabulation at that exact dimensionality. Do not create it by multiplying separate province totals, HS totals and partner totals. If BPS tables do not jointly provide the dimensions, narrow the research unit (e.g. province × commodity × year or national HS × destination × year) or obtain a licensed microdata/custom tabulation from BPS.

## Extraction manifest template
For every downloaded file or extracted table, record:
- source_id, publisher, title, catalogue/publication number, release_date, revision_date;
- exact source URL and download timestamp;
- file name, file size, SHA-256;
- page/table number and original worksheet name;
- original unit, valuation basis (FOB), currency, weight unit;
- HS nomenclature and digit level;
- province/destination coding and aggregate-row treatment;
- data status (very preliminary / preliminary / final / revised where supplied);
- extraction method, extractor, and independent verification status;
- licence/terms and permitted research use.

## Immediate acquisition sequence
1. Download the two BPS publications above and preserve originals unchanged.
2. Inspect table of contents and all tables for joint dimensionality, years, HS level and province/destination coverage.
3. Create one row per actual published observation; never interpolate missing cells.
4. Hash source files and fill the extraction manifest.
5. Run the panel audit; reconcile totals against BPS headline totals and Ministry series only after matching definitions, periods, units and revisions.
6. Freeze the first research extract only after source coverage and quality review.

## Research integrity
No empirical values have been extracted by this protocol. Catalogue metadata is not a dataset. The example data row was removed from the panel template so an illustrative value cannot accidentally enter an analysis.

## Source structure review — verified catalogue metadata (2 Jan 2027)
The BPS 2025 export publication states that it uses HS 2022 and reports net weight, FOB USD, commodity, destination country, economic grouping, loading port and province of origin. This is promising, but the landing-page abstract does not prove that every dimension is jointly cross-tabulated in one table. Inspect table titles and table bodies before assigning the panel grain.

The BPS 2024 Province of Origin publication describes 38 provinces and 2023–2024 data by sector, commodity group, commodity, main destination, net weight and FOB value. It is a useful candidate for province-origin commodity analysis, but again the joint table layout must be inspected. The monthly BPS HS bulletin describes HS2/HS8, destination country, province of loading and loading port; province of loading is NOT province of origin and must not be substituted.

### Defensible fallback hierarchy
1. If an actual table jointly reports province of origin × commodity × destination × year, use that exact grain and the stated HS nomenclature.
2. If the joint table reports only province of origin × commodity × year, use that panel; analyse destination diversification separately at national commodity × destination × year.
3. If only province totals and national HS-destination tables exist, keep two separate panels and do not manufacture province-destination cells.
4. If only national HS × destination × month is consistently available, shift the main paper to national product-destination export resilience; do not claim provincial microstructure.

### Source citations for the research record
- BPS, *Indonesia Foreign Trade Statistics: Exports 2025*, catalogue 8202026, publication 06100.26022, release 10 Aug 2026, revised 13 Aug 2026, HS 2022.
- BPS, *Exports by Province of Origin of Goods 2024*, catalogue 8202029, publication 06100.25037, release 7 Oct 2025, coverage 38 provinces and 2023–2024.
- BPS monthly *Foreign Trade Statistics Bulletin: Exports by HS*, Dec 2024, publication 06100.25007, describes HS2/HS8, destination, province of loading and port of loading. Province of loading is a different concept from province of origin.

## Updated source decision after BPS catalogue review (2 Jan 2027)

The BPS 2025 export publication abstract explicitly says the annual data are classified under HS 2022 and are presented by commodity, destination country, economic grouping, loading port and province of origin, with net weight and FOB USD. This makes it the primary candidate source for the main study. However, the abstract alone does not confirm that province × HS commodity × destination is jointly available in a single table.

The BPS publication *Exports by Province of Origin of Goods 2024* explicitly describes 38 provinces and 2023–2024 series by sector, commodity group, commodity, main destination, net weight and FOB USD. This supports a second source candidate for provincial commodity analysis, subject to checking the actual table layouts.

The BPS 2024 Book II publication explicitly describes HS 2022 commodity and destination-country data, but its abstract does not promise province of origin as a dimension. Do not combine it with provincial tables as though they shared a joint micro-record.

The BPS *Foreign Trade Statistics by SITC Code, 2023 and 2024* provides SITC 1–3 digit tables by destination country, province of origin, and province of loading. SITC may be a defensible harmonised alternative for a province-origin × destination analysis if table layouts confirm the joint cells; it is not interchangeable with HS6/HS8 product detail.

The BPS *Report on Non-Customs Data Collection 2024* describes 2024 exports by destination, province of origin, commodity and HS8. This is a separate non-customs universe. It must not be added to customs PEB totals without reconciling definitions and coverage; it may be analysed separately or used in a clearly labelled sensitivity appendix.

### Recommended empirical design fallback
Primary candidate: province of origin × commodity (at the finest common published HS/SITC level) × year, using the BPS Province of Origin series, supplemented by a separate national HS × destination × year panel for destination-market concentration. If and only if the actual BPS 2025 tables jointly provide province × commodity × destination, upgrade to that grain.

Do not assume province × HS × partner × year is available just because the abstract lists all four dimensions in prose. Inspect actual table headings and footnotes before extracting.

### Source links reviewed
- BPS Exports 2025: https://www.bps.go.id/id/publication/2026/08/10/556d446e35c86054cb33739f/statistik-perdagangan-luar-negeri-indonesia-ekspor-2025.html
- BPS Exports by Province of Origin 2024: https://www.bps.go.id/en/publication/2025/10/07/023454770c0181db62641ec4/ekspor-indonesia-menurut-provinsi-asal-barang-2024.html
- BPS Foreign Trade Statistics Exports 2024 Book II: https://www.bps.go.id/id/publication/2025/07/07/7842f42c4ae5a3247816e223/statistik-perdagangan-luar-negeri-indonesia-ekspor-2024--buku-ii.html
- BPS Foreign Trade Statistics by SITC 2023–2024: https://www.bps.go.id/en/publication/2025/08/07/9d9e51f703a0ce4148366704/foreign-trade-statistics-by-sitc-code--2023-and-2024.html
- BPS Non-Customs Data Collection 2024: https://www.bps.go.id/id/publication/2025/12/30/3004ed2033bf6c7b964f15f5/laporan-hasil-pendataan-di-luar-kepabeanan-2024.html
