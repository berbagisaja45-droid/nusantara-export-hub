# BPS Export Microdata → Research Panel: Intake SOP

## Objective
Create a traceable research extract from licensed BPS/SILASTIK export microdata without changing production systems or altering the source files.

## Required inputs
1. Original BPS DBF file(s) and all sidecar files delivered with them.
2. Official data dictionary / layout and code lists.
3. Release notes, coverage period, HS/BTKI classification and territorial codes.
4. SPPD/licence and written permission for research processing.
5. SHA-256 hash of every original file.

## Intake controls
- Keep original files immutable and access-restricted.
- Never upload licensed microdata to public GitHub, the dashboard, or an unapproved cloud service.
- Create a working copy in an approved secure research environment.
- Inspect DBF encoding, field names, numeric precision, date fields, record count and deletion flags.
- Preserve the original value of every field in a raw staging table; do not overwrite or relabel source values.
- Record source vintage and retrieval metadata at file level.

## Mapping to panel schema
| BPS candidate field | Research field | Rule |
|---|---|---|
| PROCYEAR | reference_year | Parse integer; retain source field |
| PROCMTH | reference_month | Parse only after checking official code list |
| PROVINSI | province_code/name | Map with official code list and preserve original |
| HSCODE | hs_code | Keep as text to preserve leading zeros |
| DESTCTRY | partner_country_code | Preserve original code system; map only with official key |
| DESTCTRY_L | partner_country_name | Preserve label as delivered |
| VAL (US$) | trade_value_usd | Confirm numeric scale and valuation basis |
| NETWT (kg) | netweight_kg | Confirm units and missing/suppressed conventions |
| DESCR | commodity_description | Preserve original label |
| HS / BTKI reference | hs_revision | Derive only from documented source vintage/layout |

Do not infer province code from row order or labels. If the file has no explicit numeric province code, create a documented mapping table and preserve original province name.

## Validation sequence
1. File integrity: SHA-256 and file size.
2. DBF structure: encoding, row count, fields, types, decimal precision.
3. Code domains: province, HS, destination, year/month.
4. Natural-key duplicate scan after confirming the true BPS record grain.
5. Missingness, suppression and confidentiality flags.
6. Reconcile sums of FOB value and net weight to the matching BPS publication totals at the same time, commodity and destination aggregation.
7. Compare aggregate World totals with detailed partner rows; never sum both.
8. Province boundary comparability and 34/38-province transition.
9. HS/BTKI concordance for cross-vintage analysis.
10. Generate de-identified analysis extract and a signed-off provenance manifest.

## Research readiness gates
- Gate A: legal access and licence approved.
- Gate B: layout and source semantics confirmed.
- Gate C: file integrity and schema checks pass.
- Gate D: totals reconcile within documented tolerances.
- Gate E: province and HS harmonisation documented.
- Gate F: panel coverage and missingness acceptable.
- Gate G: analysis script reproduces descriptive indicators.

A failed gate blocks estimation; exceptions require a written explanation.

## Outputs
- raw_manifest.json
- dbf_schema_report.json
- panel_audit.json
- reconciliation_report.json
- harmonisation_log.csv
- export_panel_research_extract.csv (restricted)
- export_indicators.json
- analysis_readme.md

## Security
No row-level exporter identity, address, tax identifier, or confidential information is required for this manuscript. Exclude such fields from research extracts. Store licensed raw microdata only in approved restricted storage. Never commit raw microdata to Git.
