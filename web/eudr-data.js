/* EUDR dashboard data adapter.
 * Configure window.NEH_SUPABASE_CONFIG in eudr-config.js.
 * Never place a service_role/secret key in this browser file.
 */
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? "—").replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = (n) => Number(n || 0).toLocaleString("en-US", {maximumFractionDigits:2});
const tables = ["eudr_farms","eudr_farm_plots","eudr_legality_documents","eudr_deforestation_checks","eudr_production_lots","supply_chain_shipments","eudr_shipment_lots","eudr_due_diligence_cases","eudr_case_evidence"];
let client = null;
function status(message, tone="gray") {
  const el=$("connection-status"); if(el){el.textContent=message;el.className="pill "+tone;}
}
function tableRows(id, rows, cols, render) {
  const body=$(id); if(!body)return;
  body.innerHTML = rows.length ? rows.map(row=>"<tr>"+cols.map(c=>"<td>"+esc(render?render(row,c):row[c])+"</td>").join("")+"</tr>").join("") : '<tr><td colspan="'+cols.length+'">No records in connected staging database.</td></tr>';
}
async function load() {
  const cfg=window.NEH_SUPABASE_CONFIG;
  if(!cfg?.url || !cfg?.publishableKey){
    status("Not connected · add local staging configuration","amber");
    $("data-note").textContent="Dashboard is ready to query staging, but no URL or publishable key has been configured. No demo figures are shown as live data.";
    return;
  }
  if(!/^https?:\/\//.test(cfg.url) || /service_role|secret/i.test(cfg.publishableKey)){
    status("Unsafe configuration rejected","red"); return;
  }
  try{
    const {createClient}=await import("https://esm.sh/@supabase/supabase-js@2.57.0");
    client=createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true}});
    const results=await Promise.all(tables.map(async name=>{const {data,error}=await client.from(name).select("*").limit(500);return {name,data:data||[],error};}));
    const failed=results.filter(x=>x.error);
    if(failed.length){
      status("Connected, but table access is blocked","amber");
      $("data-note").textContent="Supabase endpoint responded, but one or more EUDR tables rejected the request. This is expected while client grants/RLS policies are intentionally closed. Do not open the tables broadly; configure authenticated role policies and ownership before enabling user access. Details: "+failed.map(x=>x.name+": "+x.error.message).join(" | ");
      return;
    }
    const d=Object.fromEntries(results.map(x=>[x.name,x.data]));
    const byId=(arr,id)=>arr.find(x=>x.id===id);
    $("kpi-farms").textContent=d.eudr_farms.length;
    $("kpi-plots").textContent=d.eudr_farm_plots.length;
    $("kpi-cases").textContent=d.eudr_due_diligence_cases.length;
    const docs=d.eudr_legality_documents;
    const verified=docs.filter(x=>x.verification_status==="verified").length;
    $("kpi-evidence").textContent=docs.length?Math.round(100*verified/docs.length)+"%":"—";
    tableRows("farm-rows",d.eudr_farms,["farm_code","farm_name","producer_id","registration_status"],(r,c)=>c==="producer_id"?(cfg.showProducerIds?r[c]:String(r[c]||"").slice(0,8)+"…"):r[c]);
    tableRows("plot-rows",d.eudr_farm_plots,["plot_code","farm_id","commodity","geometry_type","plot_validity_status"]);
    tableRows("document-rows",docs,["document_type","document_number","verification_status","expires_on"]);
    tableRows("lot-rows",d.eudr_production_lots,["lot_code","commodity","quantity","quantity_unit","traceability_status"],(r,c)=>c==="quantity"?fmt(r[c]):r[c]);
    tableRows("shipment-rows",d.supply_chain_shipments,["tracking_code","destination_country","quantity","unit","shipment_status"],(r,c)=>c==="quantity"?fmt(r[c]):r[c]);
    tableRows("case-rows",d.eudr_due_diligence_cases,["case_code","destination_market","commodity","overall_status"]);
    tableRows("deforestation-rows",d.eudr_deforestation_checks,["plot_id","detected_change","risk_level","result_status","assessment_date"]);
    $("data-note").textContent="Live read from the configured Supabase endpoint. Rows shown are limited to 500 per table and reflect only records permitted by the signed-in session's RLS policies.";
    status("Connected · live staging data","green");
    $("refresh-data").disabled=false;
  }catch(e){status("Connection failed","red");$("data-note").textContent=e.message||String(e);}
}
$("refresh-data")?.addEventListener("click",load);
load();
