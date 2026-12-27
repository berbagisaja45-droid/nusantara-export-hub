/* EUDR dashboard: authenticated server-side adapter.
 * Browser calls the eudr-admin-api Edge Function only.
 * service_role is used exclusively inside the Edge Function runtime.
 */
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? "—").replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let supabase = null;
const tableDefs = [
  ["farm-rows","farms",["farm_code","farm_name","producer_id","status"]],
  ["plot-rows","plots",["plot_code","farm_id","commodity","geometry_type","status"]],
  ["document-rows","documents",["document_type","document_number","verification_status","expires_on"]],
  ["lot-rows","production_lots",["lot_code","commodity","quantity","quantity_unit","status"]],
  ["shipment-rows","shipments",["tracking_code","destination_country","quantity","unit","status"]],
  ["deforestation-rows","deforestation_checks",["plot_id","detected_change","risk_level","result_status","assessment_date"]],
  ["case-rows","cases",["case_code","destination_market","commodity","overall_status"]]
];
function setStatus(message,tone="gray"){const el=$("connection-status");if(el){el.textContent=message;el.className="pill "+tone;}}
function cell(row,key){
  const aliases={farm_name:["farm_name","name","location"],status:["status","registration_status","farm_status","plot_validity_status","traceability_status","shipment_status","overall_status","verification_status","result_status"],quantity_unit:["quantity_unit","unit"],quantity:["quantity","allocated_quantity"],document_number:["document_number","document_no","reference_number"],expires_on:["expires_on","expiry_date","valid_until"],geometry_type:["geometry_type","geometry_type_name"],detected_change:["detected_change","change_detected"],destination_market:["destination_market","destination_country"],case_code:["case_code","reference_code"]};
  for(const k of aliases[key]||[key])if(row?.[k]!==undefined&&row[k]!==null)return row[k];
  return "—";
}
function renderTable(id,rows,keys){
  const el=$(id);if(!el)return;
  el.innerHTML=rows.length?rows.map(r=>"<tr>"+keys.map(k=>"<td>"+esc(cell(r,k))+"</td>").join("")+"</tr>").join(""):'<tr><td colspan="'+keys.length+'">Belum ada data pada staging.</td></tr>';
}
function note(s){$("data-note").textContent=s;}
async function connect(){
  const cfg=window.NEH_SUPABASE_CONFIG||{};
  if(!cfg.url||!cfg.publishableKey){setStatus("Menunggu konfigurasi staging","amber");note("Isi web/eudr-config.js dengan URL lokal dan publishable/anon key dari supabase status. Jangan pernah memasukkan service_role/secret key.");return;}
  if(/service_role|sb_secret_/i.test(cfg.publishableKey)){setStatus("Kunci tidak aman ditolak","red");return;}
  const {createClient}=await import("https://esm.sh/@supabase/supabase-js@2.57.0");
  supabase=createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  const {data:{session}}=await supabase.auth.getSession();
  if(session)await loadData();else{setStatus("Silakan login sebagai administrator","amber");note("Masuk menggunakan akun Supabase Auth yang email-nya tercantum pada EUDR_ADMIN_EMAILS atau ADMIN_EMAIL di lingkungan Edge Function lokal.");}
}
async function login(){
  const email=$("eudr-email")?.value?.trim(),password=$("eudr-password")?.value;
  if(!email||!password){note("Email dan password diperlukan.");return;}
  const {data,error}=await supabase.auth.signInWithPassword({email,password});
  if(error){setStatus("Login gagal","red");note(error.message);return;}
  await loadData();
}
async function loadData(){
  if(!supabase){await connect();return;}
  const {data:{session}}=await supabase.auth.getSession();
  if(!session){setStatus("Belum login","amber");return;}
  setStatus("Memuat data server-side…","gray");
  try{
    const {data,error}=await supabase.functions.invoke("eudr-admin-api",{body:{action:"dashboard"},headers:{Authorization:"Bearer "+session.access_token}});
    if(error)throw error;
    if(!data?.ok)throw new Error(data?.error||"EUDR API rejected the request.");
    const d=data.data||{};
    for(const [id,key,cols] of tableDefs)renderTable(id,d[key]||[],cols);
    $("kpi-farms").textContent=(d.farms||[]).length;
    $("kpi-plots").textContent=(d.plots||[]).length;
    $("kpi-cases").textContent=(d.cases||[]).length;
    const docs=d.documents||[],verified=docs.filter(x=>String(x.verification_status||"").toLowerCase()==="verified").length;
    $("kpi-evidence").textContent=docs.length?Math.round(100*verified/docs.length)+"%":"—";
    setStatus("Terhubung · data staging","green");
    note("Data dibaca melalui Edge Function terautentikasi. Metadata dokumen saja yang ditampilkan; file tetap privat. Dataset kosong berarti belum ada fixture, bukan data demo.");
  }catch(e){setStatus("Gagal memuat data","red");note(e?.message||String(e));}
}
async function logout(){if(supabase)await supabase.auth.signOut();setStatus("Sesi berakhir","gray");note("Silakan login kembali untuk melihat data staging.");}
$("eudr-login")?.addEventListener("click",login);
$("eudr-logout")?.addEventListener("click",logout);
$("refresh-data")?.addEventListener("click",loadData);
connect().catch(e=>{setStatus("Inisialisasi gagal","red");note(e.message||String(e));});
