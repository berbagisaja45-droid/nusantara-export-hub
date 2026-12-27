// EUDR administrative read API. Service credentials remain server-side.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.0";

const allowedOrigins = new Set([
  "https://berbagisaja45-droid.github.io",
  "http://127.0.0.1:5500",
  "http://localhost:5500",
  "http://127.0.0.1:3000",
  "http://localhost:3000"
]);
const cors = {
  "Access-Control-Allow-Origin": allowedOrigin,
  "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: corsFor(null) });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.headers.get("origin") !== allowedOrigin) return json(403, { ok:false, error:"Origin not allowed." });
  if (req.method !== "POST") return json(405, { ok:false, error:"Method not allowed." });

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const admins = (Deno.env.get("EUDR_ADMIN_EMAILS") || Deno.env.get("ADMIN_EMAIL") || "")
    .split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  if (!url || !anonKey || !serviceKey || !admins.length) {
    return json(500, { ok:false, error:"EUDR API server configuration incomplete." });
  }

  const authHeader = req.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return json(401, { ok:false, error:"Authentication required." });

  // Validate the user's access token with Supabase Auth before using privileged DB access.
  const authClient = createClient(url, anonKey, { auth:{ persistSession:false, autoRefreshToken:false } });
  const { data:{user}, error:authError } = await authClient.auth.getUser(match[1]);
  if (authError || !user?.email) return json(401, { ok:false, error:"Session invalid or expired." });
  if (!admins.includes(user.email.toLowerCase())) return json(403, { ok:false, error:"EUDR administrator access required." });

  let body: { action?: string };
  try { body = await req.json(); } catch { return json(400, {ok:false,error:"Invalid JSON."}); }
  if (body.action !== "dashboard") return json(400, {ok:false,error:"Unsupported action."});

  const admin = createClient(url, serviceKey, { auth:{ persistSession:false, autoRefreshToken:false } });
  const specs = [
    ["farms","eudr_farms","id,farm_code,farm_name,producer_id,registration_status,regency_city,province,created_at"],
    ["plots","eudr_farm_plots","id,farm_id,plot_code,commodity,geometry_type,plot_validity_status,area_hectares,created_at"],
    ["documents","eudr_legality_documents","id,farm_id,plot_id,document_type,document_number,verification_status,expires_on,created_at"],
    ["deforestation_checks","eudr_deforestation_checks","id,plot_id,detected_change,risk_level,result_status,assessment_date"],
    ["production_lots","eudr_production_lots","id,producer_id,product_id,plot_id,lot_code,commodity,quantity,quantity_unit,traceability_status,created_at"],
    ["shipments","supply_chain_shipments","id,tracking_code,producer_id,product_id,destination_country,quantity,unit,shipment_status,estimated_departure,estimated_arrival,created_at"],
    ["shipment_lots","eudr_shipment_lots","shipment_id,production_lot_id,allocated_quantity,allocated_unit,created_at"],
    ["cases","eudr_due_diligence_cases","id,producer_id,product_id,shipment_id,case_code,destination_market,commodity,overall_status,created_at"],
    ["case_evidence","eudr_case_evidence","id,case_id,evidence_type,related_farm_id,related_plot_id,related_document_id,related_deforestation_check_id,evidence_status,created_at"]
  ] as const;

  const results = await Promise.all(specs.map(async ([key, table, columns]) => {
    const { data, error } = await admin.from(table).select(columns).order("created_at",{ascending:false}).limit(500);
    return { key, data:data || [], error:error?.message || null };
  }));
  const failed = results.filter(x => x.error);
  if (failed.length) {
    console.error("EUDR dashboard query failure", failed.map(x=>({table:x.key,error:x.error})));
    return json(503,{ok:false,error:"One or more EUDR data sources are unavailable.",tables:failed.map(x=>x.key)});
  }
  const data = Object.fromEntries(results.map(x=>[x.key,x.data]));
  return new Response(JSON.stringify({ok:true,generated_at:new Date().toISOString(),data}), { status:200, headers:cors });
});
