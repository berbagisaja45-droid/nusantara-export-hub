# EUDR Staging Development — Readiness Plan

**Status:** design and staging preparation only. This document does not certify EUDR compliance and does not authorize production deployment.

## 1. Current repository audit

The existing EUDR workspace is an interface prototype with:
- a dashboard page containing illustrative farm/plot graphics and synthetic supplier/lot rows;
- a browser adapter that authenticates with Supabase Auth and calls the `eudr-admin-api` Edge Function;
- a public configuration stub with empty URL and publishable key;
- a homepage entry point currently present only in the EUDR integration branch.

No live backend connection is configured. The synthetic map and records must never be interpreted as verified farms, plot boundaries, legality evidence, deforestation screening, or compliance results.

## 2. Safety boundaries

- Keep all development on `eudr-staging-development` until review.
- Do not merge PR #1 or deploy the EUDR workspace to the production Pages site as part of this work.
- Do not connect to or modify the production Supabase project.
- Use a dedicated staging Supabase project and synthetic fixtures first.
- Browser code may contain only the staging project URL and publishable/anon key. Never expose `service_role`, `sb_secret_`, database passwords, or other privileged credentials.
- Keep storage buckets private; issue short-lived signed URLs only after server-side authorization.
- All write operations must be authenticated, role-checked, validated server-side, and auditable.
- Do not label a supplier, plot, shipment, or product “EUDR compliant” solely because a record exists or a dashboard status is green.

## 3. Target data domains

1. **Organizations and users:** producer, cooperative, exporter, reviewer, administrator; role assignments and organization scope.
2. **Farms:** stable farm identifier, producer relationship, administrative location, country, source and verification status.
3. **Plots:** farm relationship, geometry, CRS, geolocation method, area, source evidence, validation status and version history.
4. **Commodities and production:** commodity, production period, harvest lots, quantities and units.
5. **Legality evidence:** document metadata, issuer, reference, issue/expiry dates, verification outcome and private file object key.
6. **Deforestation assessment:** applicable cut-off and assessment method, source dataset/version, imagery date, result, uncertainty, reviewer and evidence references.
7. **Supply-chain events:** aggregation, processing, split/merge, storage, dispatch and shipment allocations with quantity reconciliation.
8. **Due-diligence cases:** operator/trader, destination market, product/HS classification, risk assessment, mitigation, review decision and statement reference.
9. **Audit trail:** actor, action, object, timestamp, before/after metadata, request correlation and outcome.

Every domain needs provenance, timestamps, ownership and a defined retention policy. Geometries must be validated for coordinate reference system, validity, area and topology before acceptance.

## 4. Implementation sequence and gates

### Gate A — requirements and schema
- Confirm applicable EUDR scope, commodity/product coverage, operator roles and required evidence with qualified compliance reviewers.
- Produce a versioned data dictionary and relationship diagram.
- Define tenant/organization isolation and threat model.
- Review retention, privacy, access and audit requirements.

### Gate B — isolated backend
- Create a dedicated staging Supabase project; do not reuse production.
- Apply reviewed migrations for the domains above.
- Enable PostGIS and validate geometry ingestion.
- Define RLS for every exposed table; deny by default.
- Keep evidence storage private and use server-side signed access.
- Deploy an Edge Function that validates JWT, role, organization scope, payload and allowed actions. Keep privileged keys only in server-side secrets.
- Add audit events for all mutations and rejected privileged actions.

### Gate C — data integrity and geospatial QA
- Test invalid, empty, self-intersecting and wrong-CRS geometries.
- Test duplicate identifiers, orphan relationships, quantity balance and lot split/merge reconciliation.
- Preserve source, version, acquisition date and method for all external geospatial evidence.
- Separate screening signals from legal conclusions; require human review and evidence.

### Gate D — workflow and security QA
- Test producer, exporter, reviewer and administrator access boundaries.
- Test cross-organization reads/writes are denied.
- Test unauthenticated requests, expired sessions, privilege escalation and file URL expiry.
- Verify immutable audit history and recovery/backup procedures.
- Use synthetic fixtures only until all gates pass.

### Gate E — release decision
- Complete functional, security, geospatial and compliance review.
- Obtain explicit owner approval before merging the EUDR PR or deploying.
- Publish a release note that distinguishes verified functionality from features still in pilot.

## 5. Minimum acceptance criteria

- No live or production secrets in Git history or browser bundles.
- All sensitive tables have tested RLS policies.
- No cross-tenant data access.
- Every geometry has CRS, provenance and validation status.
- Every deforestation assessment identifies its dataset, date, method and reviewer.
- Lot/shipment quantities reconcile without silent over-allocation.
- Every write and administrative decision is auditable.
- Demo fixtures are visibly labelled and excluded from operational KPIs.
- A compliance reviewer signs off on applicable legal interpretation; software status is not a legal certification.

## 6. Current blockers

- Staging Supabase project and schema are not yet configured/verified.
- Edge Function deployment, authorization model and secret management are not yet verified.
- RLS, private storage and audit logging have not yet been tested.
- Real producer, plot and legality evidence have not been supplied/validated.
- No authoritative deforestation screening source, methodology or reviewer workflow has been approved.

**Next safe action:** complete Gate A and establish an isolated staging backend. Until then, keep the dashboard in demo/staging mode and do not publish it as an operational compliance service.
