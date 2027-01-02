# Official export data acquisition register

Updated: 2027-01-02

## Priority source: BPS Indonesia

### SILASTIK microdata — Kompilasi Data Statistik Ekspor 2021 (Revisi Tahunan)
- Landing page: https://silastik.bps.go.id/v3/index.php/mikrodata/detail/R3RSRDdTUmVwZjZGd3F1em1IMzdyQT09
- Coverage level: province.
- Format / size: DBF, 233.9 MB.
- Published microdata price shown on landing page: IDR 4,905,325.
- Update: annual revision, 12 July 2022.
- Dictionary includes: REG, DESTCTRY_L, PROVINSI, POD, DESTCTRY, PROCMTH, POD_LABEL, VAL (US$), NETWT (kg), SITC, KLP, HSCODE, DESCR, PROCYEAR.
- Data-use requirements displayed: submit use abstract, sign SPPD, pay dissemination fee.
- HS classification must be verified from the delivered layout; do not assume compatibility with later BTKI revisions.

### SILASTIK microdata — Kompilasi Data Statistik Ekspor 2024 (Revisi Tahunan)
- Landing page: https://silastik.bps.go.id/v3/index.php/mikrodata/cetak_info/dXFHMXhoY3lkK1E1cjhjaEtPQkRTQT09
- Coverage level: province.
- Format / size: DBF, 273.33 MB.
- Published microdata price shown on landing page: IDR 5,732,070.
- Last update shown: 10 July 2025.
- Dictionary includes: DESCR, DESTCTRY, DESTCTRY_L, HSCODE (BTKI 2022), KLP, NETWT, and further fields in the full dictionary.
- Verify actual delivered file layout, licence, price and current availability directly with BPS before purchase.

### Public BPS publication — Ekspor Menurut Provinsi Asal Barang
- 2021 edition: https://www.bps.go.id/id/publication/2022/09/30/4c43f01d794eeab1959367db/export-by-province-of-origin-of-goods-2021.html
- 2022 edition: https://www.bps.go.id/id/publication/2023/09/29/5f9793978b8db36dabe9016a/ekspor-menurut-provinsi-asal-barang-2022.html
- 2023 edition: https://www.bps.go.id/id/publication/2024/10/07/732704e9bcd651e8975ecf06/export-by-province-of-origin-of-goods-2023.html
- 2024 edition: https://www.bps.go.id/id/publication/2025/10/07/023454770c0181db62641ec4/export-of-indonesia-by-province-of-origin-of-goods-2024.html
- Public abstracts describe annual coverage and province, commodity, destination, net weight and FOB value. These publications are suitable for metadata and aggregate validation; do not assume they replace transaction-level/microdata.
- The 2024 publication reports a 2023–2024 series and 38 provinces.

#### Public BPS publication — Ekspor Menurut Provinsi Asal Barang 2025
- Landing page: https://www.bps.go.id/id/publication/2026/10/30/6d4ba815c3f831d7bb2bfff4/ekspor-menurut-provinsi-asal-barang-2025.html
- Published 30 October 2026.
- Coverage: 2024–2025, 38 provinces; by sector, commodity group, commodity, destination, net weight and FOB USD.
- Suitable as the latest public aggregate benchmark and a potential bridge to validate province/destination totals. It is not proven to provide the HS6 microdata needed for product-partner panel construction. Verify table detail in the downloaded publication.

## National export reference
- BPS Statistik Perdagangan Luar Negeri Indonesia Ekspor 2025: https://www.bps.go.id/id/publication/2026/08/10/556d446e35c86054cb33739f/statistik-perdagangan-luar-negeri-indonesia-ekspor-2025.html
- BPS abstract says 2025 edition uses HS 2022, reports net weight and FOB USD, and covers commodity, destination, economic group, loading port and province of origin.
- Use as national-level validation/reference, not as a substitute for the province microdata.

## Acquisition decision
The 2021 and 2024 microdata are the most directly aligned source candidates for the province × HS × destination × time paper. They are not freely downloadable from the public landing page; procurement and data-use terms must be confirmed. No purchase or data request has been submitted by this repository workflow.

## Before combining vintages
1. Obtain official data layout and licence for each vintage.
2. Confirm 2021 and 2024 field names, unit, time granularity, confidentiality and revision status.
3. Confirm HS revision and concordance; 2024 uses BTKI 2022.
4. Confirm province coding and territorial concordance for 34-to-38 province changes.
5. Check whether both years cover identical months and annual completeness.
6. Do not interpolate missing years or convert absent combinations to zero.
7. Freeze raw files and SHA-256 hashes; retain source release and extraction date.

## Data status
No BPS microdata files have been received or loaded into the research workspace. No empirical results are calculated from these source descriptions.


## Latest source check — 2 January 2027
- BPS 2025 province-origin publication is now the latest public aggregate series identified (2024–2025; 38 provinces).
- SILASTIK 2024 microdata remains the latest directly verified province-level HS microdata landing page in this source search. A 2025 SILASTIK microdata listing was not located; do not assume availability.
- Recommended acquisition path: use public 2023–2025 province-origin publications for aggregate benchmarking and request BPS confirmation of 2021–2024 (or later) province-level microdata availability, layout and licensing before procurement.
- 2023 publication covers 34 provinces while 2024/2025 publications cover 38. Do not splice province-level time series without a documented territorial concordance.
