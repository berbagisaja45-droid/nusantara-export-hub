# Trade Data Governance & Ingestion Contract

## Purpose

This is the governed data foundation for Export Opportunity Radar and Trade Intelligence Engine. The schema is in `supabase/trade-intelligence-schema.sql`. It creates tables only; it does not connect to external providers, import observations, or deploy itself.

## Source onboarding

Register a publisher in `trade_data_sources` only after checking:
- the official publisher identity and source URL;
- API/file documentation and release/version;
- access conditions, licence and redistribution limits;
- supported reporter/partner codes, HS nomenclature revision, period and trade-flow definitions;
- value currency, quantity units and revision/revision history.

Potential official source families include UN Comtrade, BPS, WTO and ITC. Each integration must be checked against its current official documentation and terms before activation. Do not assume a public website implies unrestricted API access or redistribution rights.

## Batch lifecycle

1. **staged** — source file/API response stored with retrieval timestamp and SHA-256 checksum.
2. **validated** — schema, key uniqueness, units, HS revision, country codes, time coverage and aggregates checked.
3. **accepted** — no blocker/error findings; counts and validation summary recorded.
4. **rejected** — invalid or unverifiable batch retained for audit, not used for ranking.

Do not overwrite a prior source release. Import a new batch and preserve its source release, URL, retrieval timestamp and checksum.

## Observation contract

One observation represents reporter × partner × period × HS code × HS revision × trade flow. Keep original source value/currency and normalized USD value separately. Preserve quantity and net weight with their units. A missing value is NULL, never zero. Zero is valid only when the source explicitly reports zero.

Keep aggregate partners (World/All/Areas) flagged. Never add aggregate totals to detailed partner rows. When both are present, use one documented selection rule and retain the excluded rows for traceability.

The uniqueness index is batch-scoped. Cross-batch duplicates are expected when the same period is refreshed; analytics must select one accepted source release per source/market/period or explicitly reconcile revisions.

## Acceptance checks

- Required identifiers are non-empty and normalized.
- HS code is a digit string; never cast it to a number (leading zeros matter).
- HS revision is explicit; do not combine revisions without a documented concordance.
- Reporter, partner, flow, year and period are valid.
- Trade values are non-negative; currency and USD conversion basis are documented.
- Quantity and net weight retain units.
- Duplicate natural keys within a batch are blockers.
- Aggregate and detailed partner rows are not double-counted.
- Missing years/products are reported as missing, not imputed to zero.
- Every accepted batch has a source, release, URL or file identity, retrieval time and checksum.

## Security

All warehouse tables have RLS enabled and no browser-role policies. The migration revokes access from `anon` and `authenticated` and grants operations to `service_role`. Use a server-side Edge Function or trusted ingestion worker for controlled access. Never expose the Supabase service-role key in browser JavaScript.

## Automated checks

The repository workflow `.github/workflows/trade-schema-check.yml` provisions a clean PostgreSQL 16 instance, prepares minimal Supabase-compatible roles and `auth.users`, applies the schema, then checks table presence, RLS, role grants, the natural-key index and HS-code string typing. This provides repeatable SQL compatibility checks. It does not replace applying and validating the migration in the actual Supabase project.

## Controlled CSV ingestion endpoint

The Edge Function `supabase/functions/trade-data-ingest/index.ts` accepts a JSON POST body with:
- `source_id`: UUID of an enabled row in `trade_data_sources`;
- `dataset_name`: descriptive dataset label;
- `csv`: CSV text using the observation contract;
- optional `source_release`, `source_url` (HTTPS only), `period_start`, `period_end`, `frequency`, `hs_revision` and `source_currency`.

The CSV parser handles quoted fields and escaped quotes, checks header uniqueness and row width, and preserves HS codes as strings. Validation rejects invalid periods, HS codes, trade flows, negative/non-finite numeric values and duplicate natural keys within the file. The function records a SHA-256 checksum, source provenance, batch status, row-level quality issues and audit events. Upload limits are 5 MB and 20,000 rows; observations are inserted in chunks of 500.

The endpoint requires a valid Supabase JWT and checks the user's email against the server-side `ADMIN_EMAIL`. It requires the intended Supabase warehouse schema and an enabled source record. Configure secrets only in Supabase Edge Function secrets: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY` and `ADMIN_EMAIL`. Never expose the service-role key in a browser or commit it to Git.

This endpoint is a controlled manual-file ingestion path, not an automated UN Comtrade/BPS/WTO API connector. Source licensing and source file definitions must be checked before upload. The function is committed to the repository but has not been deployed or run against production data.

## Radar integration contract

The Radar should consume only accepted batches, preserve source/batch identifiers, use consistent HS revision and period, and expose evidence coverage for every scored metric. RCA requires complete exporter and world export denominators under the same year, classification and value basis. Market growth requires a complete product-year series or an explicitly labelled partial-period method. Supplier HHI requires detailed partner rows. Scores are screening indices, not probabilities of export success.

## Current implementation boundary

The SQL schema and this contract are repository artifacts only. They have not been executed against the user's Supabase project, and no live trade-data API has been connected or authenticated.
