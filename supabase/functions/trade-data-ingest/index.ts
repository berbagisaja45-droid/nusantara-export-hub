const corsHeaders = {
  "Access-Control-Allow-Origin": "https://berbagisaja45-droid.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json"
};

const MAX_BODY_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 20000;
const CHUNK_SIZE = 500;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const HS_RE = /^[0-9]{2}([0-9]{2}){0,5}$/;
const FLOWS = new Set(["export", "import", "re_export", "re_import"]);

type CsvRow = Record<string, string>;
type Issue = { row: number; severity: "error"; issue_code: string; issue_message: string; field_name?: string; observed_value?: string };

export function parseCsv(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], field = "", quoted = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quoted) {
      if (ch === '"' && input[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"' && field.length === 0) quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && input[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((v) => v.trim() !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  if (quoted) throw new Error("CSV contains an unterminated quoted field.");
  row.push(field);
  if (row.some((v) => v.trim() !== "")) rows.push(row);
  return rows;
}

const clean = (value: unknown) => String(value ?? "").trim();
const numberOrNull = (value: string) => value === "" ? null : Number(value);
const boolValue = (value: string) => ["true", "1", "yes", "y"].includes(value.toLowerCase());

export function normalizeCsv(csv: string) {
  const matrix = parseCsv(csv.replace(/^\uFEFF/, ""));
  if (matrix.length < 2) throw new Error("CSV must contain a header and at least one data row.");
  const headers = matrix[0].map((h) => clean(h).toLowerCase());
  if (new Set(headers).size !== headers.length) throw new Error("CSV contains duplicate column names.");
  const required = ["reporter_code", "partner_code", "period_year", "hs_code", "hs_revision", "trade_flow"];
  const missing = required.filter((h) => !headers.includes(h));
  if (missing.length) throw new Error("Missing required CSV columns: " + missing.join(", "));
  if (!headers.includes("trade_value_usd") && !headers.includes("trade_value_original")) {
    throw new Error("CSV must include trade_value_usd or trade_value_original.");
  }
  const records = matrix.slice(1).map((values, index) => {
    if (values.length !== headers.length) throw new Error("CSV row " + (index + 2) + " has " + values.length + " fields; expected " + headers.length + ".");
    const raw: CsvRow = {};
    headers.forEach((header, i) => raw[header] = clean(values[i]));
    return { raw, rowNumber: index + 2 };
  });
  if (records.length > MAX_ROWS) throw new Error("CSV exceeds the maximum of " + MAX_ROWS + " data rows.");
  return records;
}

export function validateRows(records: { raw: CsvRow; rowNumber: number }[]) {
  const observations: Record<string, unknown>[] = [];
  const issues: Issue[] = [];
  const seen = new Set<string>();
  const add = (row: number, code: string, message: string, field?: string, value?: string) =>
    issues.push({ row, severity: "error", issue_code: code, issue_message: message, field_name: field, observed_value: value });

  for (const { raw, rowNumber } of records) {
    const reporter = clean(raw.reporter_code), partner = clean(raw.partner_code);
    const year = Number(raw.period_year), month = raw.period_month ? Number(raw.period_month) : null;
    const hs = clean(raw.hs_code), revision = clean(raw.hs_revision), flow = clean(raw.trade_flow).toLowerCase();
    const usd = numberOrNull(clean(raw.trade_value_usd));
    const original = numberOrNull(clean(raw.trade_value_original));
    const quantity = numberOrNull(clean(raw.quantity));
    const netweight = numberOrNull(clean(raw.netweight_kg));
    let invalid = false;
    const fail = (code: string, message: string, field?: string, value?: string) => {
      add(rowNumber, code, message, field, value); invalid = true;
    };
    if (!reporter) fail("REPORTER_REQUIRED", "Reporter code is required.", "reporter_code");
    if (!partner) fail("PARTNER_REQUIRED", "Partner code is required.", "partner_code");
    if (!Number.isInteger(year) || year < 1960 || year > 2100) fail("YEAR_INVALID", "Year must be an integer from 1960 to 2100.", "period_year", raw.period_year);
    if (month !== null && (!Number.isInteger(month) || month < 1 || month > 12)) fail("MONTH_INVALID", "Month must be an integer from 1 to 12.", "period_month", raw.period_month);
    if (!HS_RE.test(hs)) fail("HS_CODE_INVALID", "HS code must be a 2–12 digit string in two-digit increments; keep leading zeros.", "hs_code", hs);
    if (!revision) fail("HS_REVISION_REQUIRED", "HS nomenclature revision is required.", "hs_revision");
    if (!FLOWS.has(flow)) fail("TRADE_FLOW_INVALID", "Trade flow must be export, import, re_export or re_import.", "trade_flow", flow);
    if ((usd === null || !Number.isFinite(usd)) && (original === null || !Number.isFinite(original))) fail("VALUE_REQUIRED", "At least one valid trade value is required.", "trade_value_usd");
    for (const [field, value] of [["trade_value_usd", usd], ["trade_value_original", original], ["quantity", quantity], ["netweight_kg", netweight]] as const) {
      if (value !== null && (!Number.isFinite(value) || value < 0)) fail("NUMERIC_INVALID", field + " must be a non-negative finite number.", field, String(value));
    }
    if (!invalid) {
      const key = [reporter, partner, year, month ?? 0, hs, revision, flow].join("|");
      if (seen.has(key)) { fail("DUPLICATE_NATURAL_KEY", "Duplicate reporter/partner/period/HS/revision/flow key within this file."); }
      else seen.add(key);
    }
    if (invalid) continue;
    observations.push({
      reporter_code: reporter, reporter_name: clean(raw.reporter_name) || null,
      partner_code: partner, partner_name: clean(raw.partner_name) || null,
      period_year: year, period_month: month, hs_code: hs, hs_revision: revision,
      trade_flow: flow, trade_value_usd: usd, trade_value_original: original,
      original_currency: clean(raw.original_currency).toUpperCase() || null,
      quantity, quantity_unit: clean(raw.quantity_unit) || null, netweight_kg: netweight,
      is_aggregate: boolValue(clean(raw.is_aggregate)),
      source_record_key: clean(raw.source_record_key) || null
    });
  }
  return { observations, issues };
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

async function rest(url: string, key: string, path: string, init: RequestInit = {}) {
  return await fetch(url + "/rest/v1/" + path, {
    ...init,
    headers: {
      apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json",
      ...(init.headers || {})
    }
  });
}

async function sha256(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function handler(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.headers.get("origin") !== "https://berbagisaja45-droid.github.io") return json(403, { error: "Origin not allowed." });
  if (req.method !== "POST") return json(405, { error: "Method not allowed." });
  const length = Number(req.headers.get("content-length") || 0);
  if (length > MAX_BODY_BYTES) return json(413, { error: "Request exceeds the 5 MB limit." });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const adminEmail = clean(Deno.env.get("ADMIN_EMAIL")).toLowerCase();
  const publishableKey = req.headers.get("apikey") || Deno.env.get("SUPABASE_ANON_KEY") || "";
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!supabaseUrl || !serviceKey || !adminEmail || !publishableKey || !token) return json(503, { error: "Trade ingestion is not configured. Required server secrets are missing." });

  const auth = await fetch(supabaseUrl + "/auth/v1/user", { headers: { apikey: publishableKey, Authorization: "Bearer " + token } });
  if (!auth.ok) return json(401, { error: "A valid signed-in session is required." });
  const user = await auth.json();
  if (clean(user.email).toLowerCase() !== adminEmail) return json(403, { error: "Trade-data administrator access required." });

  let body: Record<string, unknown>;
  try {
    const text = await req.text();
    if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) return json(413, { error: "Request exceeds the 5 MB limit." });
    body = JSON.parse(text);
  } catch { return json(400, { error: "Request body must be valid JSON." }); }

  const sourceId = clean(body.source_id);
  const datasetName = clean(body.dataset_name);
  const csv = typeof body.csv === "string" ? body.csv : "";
  if (!UUID_RE.test(sourceId) || !datasetName || !csv) return json(400, { error: "source_id, dataset_name and csv are required." });
  if (new TextEncoder().encode(csv).length > MAX_BODY_BYTES) return json(413, { error: "CSV exceeds the 5 MB limit." });

  let parsed;
  try { parsed = normalizeCsv(csv); } catch (error) { return json(400, { error: (error as Error).message }); }
  const checked = validateRows(parsed);
  const checksum = await sha256(csv);
  const sourceResponse = await rest(supabaseUrl, serviceKey,
    "trade_data_sources?id=eq." + encodeURIComponent(sourceId) + "&enabled=eq.true&select=id,source_key,publisher,source_name&limit=1");
  if (!sourceResponse.ok) return json(503, { error: "Could not verify the registered source. Check whether the trade warehouse schema is installed." });
  const sources = await sourceResponse.json();
  if (!sources.length) return json(404, { error: "Enabled source was not found in trade_data_sources." });

  const periodStart = clean(body.period_start) || null, periodEnd = clean(body.period_end) || null;
  const isoDate = (value: string | null) => value === null || ( /^\\d{4}-\\d{2}-\\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value );
  if (!isoDate(periodStart) || !isoDate(periodEnd) || (periodStart && periodEnd && periodStart > periodEnd)) return json(400, { error: "period_start and period_end must be valid ISO dates, with start not after end." });
  const sourceUrl = clean(body.source_url) || null;
  if (sourceUrl) { try { if (new URL(sourceUrl).protocol !== "https:") throw new Error(); } catch { return json(400, { error: "source_url must be a valid HTTPS URL." }); } }
  const batchPayload = {
    source_id: sourceId, source_release: clean(body.source_release) || null,
    dataset_name: datasetName, source_url: sourceUrl,
    source_retrieved_at: new Date().toISOString(), imported_by: user.id,
    period_start: periodStart, period_end: periodEnd,
    frequency: ["annual", "quarterly", "monthly"].includes(clean(body.frequency)) ? clean(body.frequency) : "annual",
    hs_revision: clean(body.hs_revision) || null, source_currency: clean(body.source_currency).toUpperCase() || null,
    file_sha256: checksum, status: "staged", row_count: parsed.length,
    accepted_count: 0, rejected_count: checked.issues.length,
    validation_summary: { parser: "neh-csv-v1", rows_received: parsed.length, rows_valid: checked.observations.length, rows_rejected: checked.issues.length }
  };
  const batchResponse = await rest(supabaseUrl, serviceKey, "trade_import_batches?select=id", {
    method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(batchPayload)
  });
  if (!batchResponse.ok) return json(503, { error: "Could not create import batch. Confirm the warehouse schema is installed.", detail: await batchResponse.text() });
  const batches = await batchResponse.json(), batchId = batches[0]?.id;
  if (!batchId) return json(500, { error: "Batch was created without a returned identifier." });

  const audit = async (eventType: string, detail: Record<string, unknown>) => {
    await rest(supabaseUrl, serviceKey, "trade_data_audit_events", {
      method: "POST", body: JSON.stringify({ batch_id: batchId, actor_id: user.id, event_type: eventType, event_detail: detail })
    });
  };
  const recordIssues = async () => {
    if (!checked.issues.length) return;
    const payload = checked.issues.map((issue) => ({
      batch_id: batchId, severity: issue.severity, issue_code: issue.issue_code,
      issue_message: "CSV row " + issue.row + ": " + issue.issue_message,
      field_name: issue.field_name || null, observed_value: issue.observed_value || null
    }));
    for (let i = 0; i < payload.length; i += CHUNK_SIZE) {
      await rest(supabaseUrl, serviceKey, "trade_data_quality_issues", { method: "POST", body: JSON.stringify(payload.slice(i, i + CHUNK_SIZE)) });
    }
  };
  await recordIssues();
  if (checked.issues.length) {
    await rest(supabaseUrl, serviceKey, "trade_import_batches?id=eq." + batchId, {
      method: "PATCH", body: JSON.stringify({ status: "rejected", accepted_count: 0, rejected_count: checked.issues.length })
    });
    await audit("batch_rejected", { reason: "validation_errors", issue_count: checked.issues.length, checksum });
    return json(422, { status: "rejected", batch_id: batchId, rows_received: parsed.length, rows_valid: checked.observations.length, rows_rejected: checked.issues.length, issues: checked.issues.slice(0, 100), checksum });
  }

  await rest(supabaseUrl, serviceKey, "trade_import_batches?id=eq." + batchId, {
    method: "PATCH", body: JSON.stringify({ status: "validated", accepted_count: checked.observations.length, rejected_count: 0 })
  });
  for (let i = 0; i < checked.observations.length; i += CHUNK_SIZE) {
    const payload = checked.observations.slice(i, i + CHUNK_SIZE).map((observation) => ({ ...observation, batch_id: batchId, source_id: sourceId }));
    const inserted = await rest(supabaseUrl, serviceKey, "trade_observations", { method: "POST", body: JSON.stringify(payload) });
    if (!inserted.ok) {
      await rest(supabaseUrl, serviceKey, "trade_observations?batch_id=eq." + batchId, { method: "DELETE" });
      await rest(supabaseUrl, serviceKey, "trade_import_batches?id=eq." + batchId, {
        method: "PATCH", body: JSON.stringify({ status: "rejected", accepted_count: 0, rejected_count: parsed.length, validation_summary: { error: "observation_insert_failed" } })
      });
      await audit("batch_rejected", { reason: "observation_insert_failed", checksum });
      return json(500, { status: "rejected", batch_id: batchId, error: "Observation insert failed; partial rows were rolled back by cleanup. Inspect server logs." });
    }
  }

  const final = await rest(supabaseUrl, serviceKey, "trade_import_batches?id=eq." + batchId, {
    method: "PATCH", body: JSON.stringify({ status: "accepted", accepted_count: checked.observations.length, rejected_count: 0 })
  });
  if (!final.ok) {
    await rest(supabaseUrl, serviceKey, "trade_observations?batch_id=eq." + batchId, { method: "DELETE" });
    await rest(supabaseUrl, serviceKey, "trade_import_batches?id=eq." + batchId, {
      method: "PATCH", body: JSON.stringify({ status: "rejected", accepted_count: 0, rejected_count: parsed.length })
    });
    await audit("batch_rejected", { reason: "finalize_failed", checksum });
    return json(500, { status: "rejected", batch_id: batchId, error: "Could not finalize batch; inserted observations were removed." });
  }
  await audit("batch_accepted", { rows: checked.observations.length, checksum, source: sources[0].source_key });
  return json(200, { status: "accepted", batch_id: batchId, source: sources[0], rows_received: parsed.length, rows_accepted: checked.observations.length, rows_rejected: 0, checksum });
}

if (import.meta.main) Deno.serve(handler);
