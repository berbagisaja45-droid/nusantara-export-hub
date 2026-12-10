# Nusantara Export Hub

**From West Sumatra to Global Markets** — a regional export discovery and trade-intelligence platform.

This repository contains the public web experience, export intelligence modules, Supabase database foundations, Edge Functions and Android shell.

## Platform modules

| Module | Purpose |
|---|---|
| Marketplace & Buyer Catalog | Discover regional products and suppliers |
| Regional Map | Explore West Sumatra's export geography |
| Export Readiness | Assess supplier readiness |
| Global Buyer Intelligence | Organize buyer-market research |
| Destination Compliance | Screen destination-market requirements |
| Export Opportunity Intelligence | Explore product-market opportunities |
| Trade Intelligence Engine | Analyze trade flows, suppliers, HHI and market share |
| Competitiveness Lab | Examine export competitiveness |
| Export Opportunity Radar | Rank product × destination opportunities with transparent weights and evidence coverage |
| Supply Chain Tracking | Follow supply-chain information |

The main navigation is in `web/index.html`.

## Trade-data integrity

The Radar is a **screening and decision-support tool**, not a probability model or a guarantee of export success.

Core safeguards:
- Missing product-year observations are not silently converted to zero.
- Import CAGR is withheld when the selected product-year series is incomplete.
- Aggregate partner rows (World/All/Areas) must not be added to detailed partner rows.
- HS codes remain strings so leading zeros are preserved.
- RCA requires comparable exporter and world denominators for the same year and HS classification.
- Product Mix Fit is a product-level measure; overall TCI is retained as aggregate market context.
- Scores disclose evidence coverage and must be interpreted with source limitations.

## Administrator trade-data ingestion

The administrator upload workspace is `web/trade-data-ingestion.html`, linked from the main dashboard. It signs in through Supabase Auth, keeps the access token in memory, and submits official CSV files to the JWT-protected `trade-data-ingest` Edge Function. It never contains a service-role credential.

The page is an interface only: the target warehouse schema and Edge Function must be deployed to the correct Supabase project, and an enabled source must be registered, before imports can run.

## Trade intelligence warehouse

The proposed governed warehouse schema is in:
- `supabase/trade-intelligence-schema.sql`
- `docs/trade-data-governance.md`

The schema defines source registry, import batches, normalized trade observations, quality issues and audit events. It enables RLS and denies direct browser-role access; trusted server-side ingestion must use protected credentials.

**Important:** these SQL files are repository artifacts. They have not been applied to a live Supabase project. No external trade-data provider is connected or authenticated merely by adding this schema.

## Automated schema checks

`.github/workflows/trade-schema-check.yml` runs on changes to `supabase/**` and on pull requests. It provisions a clean PostgreSQL 16 test database, creates the minimal Supabase roles/auth reference needed by the schema, applies the warehouse SQL, and checks:
- all five warehouse tables exist and have RLS enabled;
- browser roles do not receive direct SELECT access;
- `service_role` receives the expected table privileges;
- the observation natural-key index exists;
- HS codes remain string-typed to preserve leading zeros.

This is a PostgreSQL compatibility and schema smoke test, not proof that the migration has been applied to a production Supabase project. Confirm a green GitHub Actions run before treating the check as passed.

## Controlled CSV trade-data ingestion

The server-side ingestion function is in `supabase/functions/trade-data-ingest/`. It accepts normalized CSV data only from the configured administrator, verifies the registered/enabled source, computes a SHA-256 checksum, validates each row and duplicate natural keys, records a batch, and writes observations in bounded chunks. Invalid files are rejected with row-level quality issues; partial observation writes are cleaned up if a later write fails.

Required CSV columns: `reporter_code, partner_code, period_year, hs_code, hs_revision, trade_flow`, plus at least one of `trade_value_usd` or `trade_value_original`. Optional columns include reporter/partner names, period_month, original_currency, quantity, quantity_unit, netweight_kg, is_aggregate and source_record_key. Maximum request size is 5 MB and maximum rows are 20,000.

Before deployment, apply the warehouse schema to the intended Supabase project, register and enable an approved source, then configure server-side secrets: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY` (or send the publishable key as `apikey`) and `ADMIN_EMAIL`. Keep `verify_jwt = true`; the function also verifies the signed-in user against the configured administrator email. Never put the service-role key in the browser.

The ingestion function is committed but **not deployed**. It has not imported any live observations. Its Deno type-check and unit tests are defined in `.github/workflows/trade-ingestion-check.yml`; confirm a successful run before deployment.

## Supabase and security

- Existing marketplace schema: `supabase/schema.sql`
- Trade warehouse proposal: `supabase/trade-intelligence-schema.sql`
- Edge Functions: `supabase/functions/`
- Never expose a Supabase `service_role` key in browser code.
- Review provider licensing, API terms, data definitions and refresh limits before activating any source integration.

## Local web preview

Serve the `web/` directory with any static HTTP server, or open `web/index.html` for a basic preview. Some browser features and relative paths work best over HTTP rather than a direct file URL.

## GitHub Pages deployment

The workflow is `.github/workflows/pages.yml`. It deploys the `web/` directory when files under `web/**` or the workflow change on `main`. It validates the admin JavaScript and parses all inline Radar scripts before uploading the Pages artifact.

A successful repository commit is not proof that a Pages deployment completed. Confirm the latest Actions run and the deployed site before announcing release.

## Responsible interpretation

- Preserve source release, retrieval timestamp, file checksum and HS revision.
- Do not mix incompatible nomenclature revisions without a documented concordance.
- Keep original values, currencies, quantities and units alongside normalized values.
- Treat manual supplier-readiness and market-access inputs as analyst assessments until supported by documentary evidence.
- Do not publish simulated or illustrative figures as observed trade data.
