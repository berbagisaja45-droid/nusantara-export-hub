# Research dataset contract — Indonesia export diversification and resilience

## Purpose
This contract defines a reproducible province × HS product × destination × year panel for descriptive and econometric research. It is a schema/template, not an empirical dataset. The example row in the CSV template is illustrative and MUST be replaced; never include it in estimation.

## Unit of observation
One row = province of origin × HS code × HS revision × partner destination × year × trade flow × selected source release.

## Mandatory fields
- reference_year: integer year.
- province_code / province_name: official BPS province identifiers and labels, with a documented concordance across boundary changes.
- hs_code: text, preserve leading zeros; use a consistent HS level within each analysis.
- hs_revision: explicit nomenclature (e.g. HS 2017 / HS 2022); do not pool revisions without a documented concordance.
- partner_country_code / partner_country_name: documented country coding system.
- trade_flow: export only for export-diversification outcomes.
- trade_value_usd: comparable USD basis; retain original currency and conversion details in batch metadata where available.
- netweight_kg: numeric, NULL when not reported; never replace missing with zero.
- source_batch_id, publisher, release, URL and retrieval timestamp: provenance.
- data_status and is_estimated: retain official release status and estimation flag.

## Research variables to derive (never manually invent)
1. Export value by province, HS product, destination and year.
2. Product diversification: product shares and HHI = sum of squared product shares.
3. Destination diversification: destination shares and HHI = sum of squared destination shares.
4. Export growth and CAGR only for valid endpoints with consistent coverage.
5. RCA only if province-product exports and national-product exports, and province-total and national-total exports, are all available under the same year, HS revision, product level and value basis. Do not use partner-level rows to create denominators if aggregate coverage is incomplete or double-counted.
6. Resilience outcomes: pre-shock baseline, shock exposure and recovery horizon must be explicitly pre-specified; avoid selecting shock windows after seeing outcomes.

## Non-negotiable quality gates
- Remove no observations silently. Preserve raw input and record every exclusion.
- Detect duplicate natural keys: province_code × hs_code × hs_revision × partner_country_code × year × trade_flow × source release.
- Separate World/aggregate partner rows from detailed destinations; never sum both.
- Do not equate absent records with zero exports.
- Harmonize province boundaries and HS revisions before longitudinal comparisons.
- Verify units, valuation basis (FOB/CIF where relevant), exchange-rate conversion, confidentiality/suppression, revisions and source licensing.
- One accepted source release per key-period in the analysis extract, with explicit supersession rules.
- Protect commercially sensitive supplier/buyer records; research extracts should be anonymized and access-controlled.

## Identification discipline
A panel fixed-effects association is not automatically causal. Difference-in-differences requires defensible treatment timing, comparison group, parallel-trends evidence and no material anticipation/spillover. Shift-share instruments require exogeneity of shares/shocks and robust inference. Report clustering level, few-cluster limitations, missingness, sensitivity and placebo/falsification tests.

## Current platform inventory
The read-only inventory on 2 Jan 2027 returned zero rows in nine core tables, including trade_observations and trade_import_batches. Therefore this contract does not establish that an empirical panel currently exists. Populate only with genuine, licensed, provenance-preserving source data, then rerun the inventory and quality audit.

## Reproducibility bundle
Every manuscript extract should include: immutable raw source files; SHA-256 hashes; data dictionary; source/batch manifest; cleaning/exclusion log; HS and province concordance; analysis code; environment lock; tables/figures; and a README with exact run instructions.
