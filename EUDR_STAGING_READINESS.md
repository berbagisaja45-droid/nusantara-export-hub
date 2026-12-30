# EUDR Staging Readiness & Acceptance Plan

Status: DEVELOPMENT / DEMO ONLY  
Branch: `eudr-staging-development`  
Production: unchanged. PR #1 remains unmerged.

## 1. Current implementation inventory

The existing EUDR workspace consists of:
- `web/eudr-dashboard.html`: user interface with illustrative farm/plot shapes and explicitly synthetic sample rows.
- `web/eudr-data.js`: browser adapter that authenticates with Supabase Auth and calls the `eudr-admin-api` Edge Function.
- `web/eudr-config.js`: intentionally blank public configuration. It must contain only a staging project URL and publishable/anon key when local staging is authorized.
- An additive EUDR card in `web/index.html` on the EUDR integration branch.

The repository does not currently include a deployable EUDR Edge Function, reviewed database migrations, storage policies, or populated staging fixtures. Therefore live EUDR data and end-to-end operations are NOT implemented yet.

## 2. Non-negotiable environment boundaries

1. Use a dedicated Supabase staging project, separate from production and from unrelated UINIB-ILMS / BKD projects.
2. Never use a production service-role key in browser code, GitHub Pages, repository files, screenshots, or local committed configuration.
3. Browser code may contain only the staging project URL and publishable/anon key. Privileged access stays inside an Edge Function secret.
4. Keep real producer identity, farm coordinates, land documents, shipment records and personal data out of fixtures and public Pages.
5. Apply least-privilege RLS, private Storage buckets, authenticated server-side authorization and auditable administrative actions.
6. Do not connect a live project until the project owner explicitly confirms the intended staging project and authorization.

## 3. Data model required for review (not yet deployed)

Proposed logical entities:
- producers: legal entity / supplier identity, verification state.
- farms: producer relationship, farm reference, country, administrative area.
- plots: farm relationship, GeoJSON geometry, CRS, area, source, capture date, validation state.
- legality_documents: private object reference, document type, issuer, validity dates, review state.
- deforestation_assessments: plot, method, source dataset/version, temporal coverage, assessment result, reviewer and evidence.
- production_lots: commodity, quantity, unit, origin plot/farm allocation.
- lot_allocations: lot-to-shipment quantities with conservation checks.
- shipments: destination, dates, product and linked lots.
- due_diligence_cases: operator/trader, market, commodity, risk conclusion, mitigation and review state.
- audit_events: actor, action, entity, timestamp, request/correlation ID and non-sensitive change summary.

Use stable UUID primary keys, foreign keys, created/updated timestamps, explicit status enums/check constraints, and immutable audit events. Avoid storing document contents in ordinary table columns; store them in a private bucket and retain metadata/object references only.

## 4. Geospatial validation gate

- Normalize geometry to WGS84 / EPSG:4326 for exchange, preserve source CRS and transformation provenance.
- Validate GeoJSON type, coordinate order, finite ranges, polygon closure, self-intersections, empty geometry and duplicate plot submissions.
- Calculate area using an appropriate projected/geodesic method; do not calculate authoritative area from raw longitude/latitude planar units.
- Record source, capture timestamp, precision/accuracy, field-verification state and reviewer.
- A schematic polygon or centroid is not evidence of a verified farm boundary.
- Store deforestation screening source/version, acquisition date, temporal baseline, method, limitations and reviewer; automated screening is evidence for risk assessment, not a legal conclusion.

## 5. Traceability and quantity integrity

- Every production lot must link to one or more verified origins.
- Every allocation must reference an existing lot and shipment.
- Enforce allocated quantity <= available lot quantity, with unit normalization and transaction-safe updates.
- Preserve a chain of custody and append-only audit trail for changes to origin, quantity, status and shipment.
- Block due-diligence completion when mandatory evidence, origin linkage or risk review is missing.

## 6. Due diligence workflow gate

Case states should be explicit and controlled, for example:
`draft -> evidence_pending -> risk_assessment -> mitigation_required -> reviewed -> approved_for_submission`.
Do not imply that a dashboard status equals regulatory compliance or that a DDS has been submitted to an official system. Store submission reference and response only after an actual authorized submission integration exists.

## 7. Acceptance tests before any production merge

- [ ] Staging project identity and owner authorization confirmed.
- [ ] Database migrations reviewed and applied to staging only.
- [ ] RLS tests cover anonymous, authenticated producer, reviewer, administrator and service function roles.
- [ ] Storage is private; unauthorized download and enumeration are denied.
- [ ] Edge Function verifies JWT and performs server-side role checks; no service-role key reaches the browser.
- [ ] Geospatial validation tests cover valid polygon, invalid coordinates, unclosed/self-intersecting polygon, wrong geometry type and duplicate plot.
- [ ] Quantity tests cover valid allocation, over-allocation, unit mismatch and concurrent allocation.
- [ ] Audit tests cover create/update/review/approve/export and denied actions.
- [ ] Demo fixtures are synthetic and clearly labelled.
- [ ] Browser tests pass at desktop and 390px mobile widths.
- [ ] Regulatory review confirms current scope, commodity coverage, cut-off date and applicable EU requirements before compliance claims are enabled.
- [ ] Explicit owner approval to merge and deploy.

## 8. Current decision

Continue isolated development and static QA only. Do not merge PR #1, deploy Pages, create or alter production Supabase resources, or load real producer/farm data until the gates above are satisfied.
