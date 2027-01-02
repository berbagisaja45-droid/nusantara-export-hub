# Manuscript 1 — empirical execution plan

## Working title
**Export Diversification and Destination-Market Concentration in Indonesian Provinces: A Product–Partner Panel**

## Research objective
Document heterogeneity in product and destination concentration across Indonesian provinces and how concentration evolves over time. The first paper is deliberately descriptive and measurement-focused; causal claims will be added only if a credible source of exogenous variation is identified.

## Main questions
1. How does export concentration differ across provinces and over time?
2. Are provinces more concentrated by product or by destination?
3. Which provinces experience persistent destination dependence versus broader market diversification?
4. How sensitive are findings to HS aggregation level, destination definitions and source release?

## Unit and outcomes
Province × year × HS revision × source release (derived from detailed province × HS × destination × year rows).
- Product HHI: sum of squared product export shares.
- Destination HHI: sum of squared partner export shares.
- Top-1 and top-5 destination shares.
- Number of distinct HS products and destination partners.
- Export growth only where year coverage and source definitions are consistent.

## Data and minimum sample gate
Use official BPS provincial export-by-commodity and destination data (or another explicitly licensed official source). Minimum empirical gate: at least 30 provinces, 5 consecutive years, consistent HS nomenclature or documented concordance, comparable USD valuation, and documented coverage of suppressed/missing values. These are project design thresholds, not claims about available data. Province split/formation years require a stable territorial concordance or separate sensitivity analysis.

## Analysis plan
1. Freeze raw files and SHA-256 hashes; record publisher, title, release, retrieval date, URL, licence and any revisions.
2. Reconcile provincial totals against national totals and detailed partner rows against aggregate World totals; never add aggregate and component rows.
3. Audit duplicate natural keys, missingness, zero-versus-absent records, units, HS revisions and province codes.
4. Construct product and destination shares; report HHI on 0–1 and optionally 0–10,000 scales, top-1/top-5 shares and effective number of markets (1/HHI).
5. Describe trends and between-province heterogeneity; map only when geographic identifiers are consistent.
6. Robustness: HS2/HS4/HS6, alternative partner aggregation, leave-one-destination-out, exclude confidentiality/suppression years, and alternative consistent source releases.
7. Consider panel fixed effects only for a clearly specified outcome and covariates; interpret as conditional association. Do not claim policy effects without credible identification.

## Proposed tables and figures
- Table 1: source provenance and coverage.
- Table 2: sample composition, missingness and reconciliation.
- Table 3: descriptive statistics for HHI and market breadth.
- Table 4: province rankings and persistence (not a causal ranking).
- Figure 1: annual product and destination HHI distributions.
- Figure 2: province trajectories and market breadth.
- Figure 3: concentration vs export scale, with uncertainty/coverage annotations.
- Appendix: HS and province concordance, source releases, sensitivity checks.

## Threats to validity
Confidentiality and suppressed values; changes in province boundaries; HS revisions; partner-country coding; re-exports and province-of-origin attribution; source release revisions; missing values incorrectly interpreted as zero; aggregation errors; short time series and small province counts.

## Q1 positioning
The paper needs a theoretical contribution beyond calculating HHI: explain how subnational production structures and destination dependence interact in a decentralised emerging economy, and establish a novel, validated province–product–destination panel. Journal fit should be selected only after literature review and results. No acceptance or quartile outcome can be guaranteed.

## Status
Protocol only. No empirical estimates or findings are reported. Production research tables currently have zero rows in the last read-only inventory (2 Jan 2027). The next blocking input is genuine official source data and its metadata.
