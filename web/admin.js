const SUPABASE_URL = "https://qbvbiaiwlgldxbnkpoyz.supabase.co";
const KEY="sb_publishable_73V0_NwW1j5pZTTdq15mwQ_irBusD0u";
const ENDPOINT=SUPABASE_URL+"/functions/v1/admin-api";
const MATCHING_ENDPOINT=SUPABASE_URL+"/functions/v1/rfq-matching";
const PRODUCT_CATALOG_ENDPOINT=SUPABASE_URL+"/functions/v1/product-catalog";
const SUPPLY_CHAIN_ENDPOINT=SUPABASE_URL+"/functions/v1/supply-chain-api";
let supplyShipments=[];\nlet producerRecords=[];
let accessToken=null;
let rfqRecords=[];
let productRecords=[];
const $=id=>document.getElementById(id);
const RFQ_STATUSES=[["new","New"],["reviewing","Reviewing"],["matched","Matched"],["introduced","Introduced"],["closed","Closed"],["rejected","Rejected"]];
function note(id,msg){$(id).textContent=msg;}
async function api(method="GET",body=null,resource="producers"){
 const url=method==="GET"&&resource==="rfqs"?ENDPOINT+"?resource=rfqs":ENDPOINT;
 const r=await fetch(url,{method,headers:{apikey:KEY,Authorization:"Bearer "+accessToken,"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});
 const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||"Request failed");return j;
}
async function matchingApi(method="GET",body=null,rfqId=null){
 const url=method==="GET"?MATCHING_ENDPOINT+"?rfq_id="+encodeURIComponent(rfqId||""):MATCHING_ENDPOINT;
 const r=await fetch(url,{method,headers:{apikey:KEY,Authorization:"Bearer "+accessToken,"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});
 const j=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(j.error||"Supplier matching request failed");
 return j;
}

async function productCatalogApi(method="GET",body=null){
 const r=await fetch(PRODUCT_CATALOG_ENDPOINT,{method,headers:{apikey:KEY,Authorization:"Bearer "+accessToken,"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});
 const j=await r.json().catch(()=>({}));
 if(!r.ok)throw new Error(j.error||"Product catalog request failed");
 return j;
}
const overviewLoaded={producers:false,products:false,rfqs:false,shipments:false};
function overviewValue(id,value,loaded){$(id).textContent=loaded?String(value):"—";}
function updateOverviewSummary(){
 overviewValue("kpi-overview-producers",producerRecords.length,overviewLoaded.producers);
 overviewValue("kpi-overview-verified",producerRecords.filter(p=>p.verification_status==="verified").length,overviewLoaded.producers);\n overviewValue("kpi-overview-products",productRecords.length,overviewLoaded.products);
 overviewValue("kpi-overview-published",productRecords.filter(p=>p.publication_status==="published").length,overviewLoaded.products);\n overviewValue("kpi-overview-active-rfqs",rfqRecords.filter(q=>["new","reviewing","matched","introduced"].includes(q.status)).length,overviewLoaded.rfqs);
 overviewValue("kpi-overview-shipments",supplyShipments.filter(s=>s.shipment_status==="in_progress").length,overviewLoaded.shipments);
}

function updateProductSummary(){
 $("kpi-product-total").textContent=String(productRecords.length);
 $("kpi-product-pending").textContent=String(productRecords.filter(p=>p.publication_status==="pending").length);
 $("kpi-product-published").textContent=String(productRecords.filter(p=>p.publication_status==="published").length);
}

function toggleProductDetails(product,row,button){
 const current=row.nextElementSibling;
 if(current&&current.classList.contains("product-detail-row")){current.remove();button.textContent="View details";return;}
 const detail=document.createElement("tr");detail.className="product-detail-row";
 const cell=document.createElement("td");cell.colSpan=9;
 const panel=document.createElement("div");panel.className="product-detail-panel";
 const heading=document.createElement("h3");heading.textContent=product.name+" — submission details";panel.appendChild(heading);
 const description=document.createElement("p");description.textContent=product.description||"No description supplied.";panel.appendChild(description);
 const specs=product.specifications||{};
 const items=[
  ["Origin",product.origin_regency_city],["Grade",specs.grade],["Packaging",specs.packaging],
  ["Shelf life",specs.shelf_life],["Quality standard",specs.quality_standard],
  ["Storage conditions",specs.storage_conditions],["Additional notes",specs.additional_notes],
  ["Certifications claimed",Array.isArray(product.certifications)?product.certifications.join(", "):""]
 ].filter(item=>item[1]);
 const list=document.createElement("dl");list.className="product-detail-list";
 items.forEach(([label,value])=>{const term=document.createElement("dt");term.textContent=label;const description=document.createElement("dd");description.textContent=value;list.append(term,description);});
 panel.appendChild(list);
 const images=Array.isArray(product.image_urls)?product.image_urls:[];
 const imageHeading=document.createElement("strong");imageHeading.textContent="Product image links";panel.appendChild(imageHeading);
 if(images.length){
  const imageList=document.createElement("ul");
  images.forEach((url,index)=>{const li=document.createElement("li"),link=document.createElement("a");link.href=url;link.target="_blank";link.rel="noopener noreferrer";link.textContent="Open product image "+(index+1);li.appendChild(link);imageList.appendChild(li);});
  panel.appendChild(imageList);
 }else{
  const noImage=document.createElement("p");noImage.textContent="No product image supplied.";panel.appendChild(noImage);
 }
 const caution=document.createElement("p");caution.className="product-review-caution";caution.textContent="Certification names and specifications are supplier-provided claims. Check supporting documents and contact the registered supplier before publication.";panel.appendChild(caution);
 cell.appendChild(panel);detail.appendChild(cell);row.after(detail);button.textContent="Hide details";
}
function renderProducts(){
 const rows=$("product-rows");rows.replaceChildren();
 const query=($("product-search").value||"").trim().toLowerCase();
 const filtered=productRecords.filter(p=>{
  const supplier=p.producers||{};
  const haystack=[p.name,p.category,p.hs_code,p.moq,p.monthly_capacity,p.indicative_price,supplier.business_name,supplier.regency_city].filter(Boolean).join(" ").toLowerCase();
  return !query||haystack.includes(query);
 });
 for(const p of filtered){
  const tr=document.createElement("tr"),supplier=p.producers||{};
  addCell(tr,p.name);
  addCell(tr,[supplier.business_name,supplier.regency_city||p.origin_regency_city,[supplier.contact_person,supplier.email||supplier.phone_whatsapp].filter(Boolean).join(" · ")].filter(Boolean).join(" | "));
  addCell(tr,p.category);addCell(tr,p.hs_code||"—");
  addCell(tr,[p.moq?"MOQ: "+p.moq:"",p.monthly_capacity?"Capacity: "+p.monthly_capacity:""].filter(Boolean).join(" | ")||"—");
  addCell(tr,p.indicative_price?[p.indicative_price,p.currency||"USD"].join(" "):"—");
  addCell(tr,p.created_at?new Date(p.created_at).toLocaleString():"—");
  const detailTd=document.createElement("td"),detailButton=document.createElement("button");detailButton.type="button";detailButton.className="button match-button";detailButton.textContent="View details";
  detailButton.addEventListener("click",()=>toggleProductDetails(p,tr,detailButton));detailTd.appendChild(detailButton);tr.appendChild(detailTd);
  const td=document.createElement("td"),select=document.createElement("select");select.className="admin-select";
  [["pending","Pending review"],["draft","Draft"],["published","Published"],["archived","Archived"]].forEach(([value,label])=>{const option=document.createElement("option");option.value=value;option.textContent=label;select.appendChild(option);});
  select.value=p.publication_status||"pending";
  select.addEventListener("change",()=>updateProductStatus(p.id,select.value,select));
  td.appendChild(select);tr.appendChild(td);rows.appendChild(tr);
 }
 if(!filtered.length){const tr=document.createElement("tr"),td=addCell(tr,"No product submissions match this search.");td.colSpan=9;rows.appendChild(tr);}
 $("product-result-count").textContent=filtered.length+" of "+productRecords.length+" product(s) shown.";
}
async function loadProducts(){
 try{
  const result=await productCatalogApi("GET");
  productRecords=result.products||[];overviewLoaded.products=true;
  updateProductSummary();updateOverviewSummary();renderProducts();
  note("admin-note",productRecords.length+" product catalog record(s) loaded from Supabase.");
 }catch(err){overviewLoaded.products=false;updateOverviewSummary();note("admin-note","Product catalog: "+err.message);}
}
async function updateProductStatus(id,status,select){
 select.disabled=true;
 try{
  await productCatalogApi("POST",{action:"update_status",id,status});
  const refreshed=await productCatalogApi("GET");
  productRecords=refreshed.products||[];
  const saved=productRecords.find(p=>p.id===id);
  if(!saved||saved.publication_status!==status)throw new Error("Supabase has not confirmed the product publication status.");
  updateProductSummary();renderProducts();
  note("admin-note","Product publication status saved and verified: "+status+".");
 }catch(err){note("admin-note",err.message);await loadProducts();}
 finally{if(select.isConnected)select.disabled=false;}
}
$("product-search").addEventListener("input",renderProducts);
$("login-form").addEventListener("submit",async e=>{
 e.preventDefault();const f=new FormData(e.currentTarget);
 try{
  const r=await fetch(SUPABASE_URL+"/auth/v1/token?grant_type=password",{method:"POST",headers:{apikey:KEY,"Content-Type":"application/json"},body:JSON.stringify({email:f.get("email"),password:f.get("password")})});
  const j=await r.json();if(!r.ok)throw new Error(j.msg||j.message||j.error_description||"Sign in failed");
  accessToken=j.access_token;await Promise.all([loadProducers(),loadRfqs(),loadProducts(),loadSupplyShipments()]);
  updateOverviewSummary();
  $("login-panel").classList.add("hidden");$("dashboard").classList.remove("hidden");
 }catch(err){note("login-note",err.message);}
});

$("forgot-password-link").addEventListener("click",async e=>{
 e.preventDefault();
 const email=$('login-form').elements.email.value.trim();
 if(!email){note("login-note","Enter your admin email first, then choose Forgot password.");$('login-form').elements.email.focus();return;}
 const link=e.currentTarget;link.setAttribute("aria-busy","true");
 try{
  const redirectTo="https://berbagisaja45-droid.github.io/nusantara-export-hub/reset-password.html";
  const response=await fetch(SUPABASE_URL+"/auth/v1/recover?redirect_to="+encodeURIComponent(redirectTo),{
   method:"POST",headers:{apikey:KEY,"Content-Type":"application/json"},body:JSON.stringify({email})
  });
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.msg||result.message||result.error_description||"Password recovery request failed");
  note("login-note","If this email belongs to an account, a password reset link has been sent. Check Inbox and Spam.");
 }catch(err){note("login-note","Could not request password reset: "+err.message);}
 finally{link.removeAttribute("aria-busy");}
});

function addCell(tr,value,cls=""){const td=document.createElement("td");td.textContent=value??"—";if(cls)td.className=cls;tr.appendChild(td);return td;}
async function loadProducers(){
 note("admin-note","Loading producer records...");
 try{const j=await api();producerRecords=j.producers||[];overviewLoaded.producers=true;updateOverviewSummary();const rows=$("producer-rows");rows.replaceChildren();
  for(const p of j.producers||[]){const tr=document.createElement("tr");
   [p.business_name,p.regency_city,[p.contact_person,p.email||p.phone_whatsapp].filter(Boolean).join(" · "),p.description,p.verification_status||"pending"].forEach((v,i)=>addCell(tr,v,i===4?"status":""));
   const td=document.createElement("td"),actions=document.createElement("div");actions.className="admin-actions";
   [["verified","Approve"],["rejected","Reject"],["pending","Reset"]].forEach(([status,label])=>{const b=document.createElement("button");b.className="button "+(status==="rejected"?"danger":status==="pending"?"secondary":"");b.textContent=label;b.addEventListener("click",()=>reviewProducer(p.id,status));actions.appendChild(b);});
   td.appendChild(actions);tr.appendChild(td);rows.appendChild(tr);
  }
  note("admin-note",(j.producers||[]).length+" producer record(s) loaded.");
 }catch(err){overviewLoaded.producers=false;updateOverviewSummary();note("admin-note",err.message);}
}
async function reviewProducer(id,status){if(!confirm("Change producer status to "+status+"?"))return;try{await api("POST",{id,status});await loadProducers();}catch(err){note("admin-note",err.message);}}
function updateRfqSummary(){
 const count=status=>rfqRecords.filter(q=>q.status===status).length;
 $("kpi-rfq-total").textContent=String(rfqRecords.length);
 $("kpi-rfq-new").textContent=String(count("new"));
 $("kpi-rfq-reviewing").textContent=String(count("reviewing"));
 $("kpi-rfq-matched").textContent=String(count("matched")+count("introduced"));
 $("kpi-rfq-closed").textContent=String(count("closed")+count("rejected"));
}
function renderRfqs(){
 const rows=$("rfq-rows");rows.replaceChildren();
 const query=($("rfq-search").value||"").trim().toLowerCase();
 const statusFilter=$("rfq-status-filter").value||"all";
 const filtered=rfqRecords.filter(q=>{
  const searchable=[q.buyer_company,q.contact_name,q.email,q.destination_country,q.product_required,q.quantity,q.target_timeline,q.specifications].filter(Boolean).join(" ").toLowerCase();
  return (!query||searchable.includes(query))&&(statusFilter==="all"||q.status===statusFilter);
 });
 for(const q of filtered){
  const tr=document.createElement("tr");
  addCell(tr,[q.buyer_company,q.contact_name,q.email].filter(Boolean).join(" · "));
  addCell(tr,q.destination_country);addCell(tr,q.product_required);addCell(tr,q.quantity);
  addCell(tr,[q.target_timeline,q.specifications].filter(Boolean).join(" | "));
  addCell(tr,q.created_at?new Date(q.created_at).toLocaleString():"—");
  const td=document.createElement("td"),select=document.createElement("select");select.className="admin-select";
  RFQ_STATUSES.forEach(([value,label])=>{const opt=document.createElement("option");opt.value=value;opt.textContent=label;select.appendChild(opt);});
  select.value=RFQ_STATUSES.some(([v])=>v===q.status)?q.status:"new";
  select.addEventListener("change",()=>updateRfq(q.id,select.value,select));td.appendChild(select);tr.appendChild(td);
  const matchTd=document.createElement("td");
  const detailButton=document.createElement("button");detailButton.type="button";detailButton.className="button secondary match-button";detailButton.textContent="View details";
  const detailPanel=document.createElement("div");detailPanel.className="rfq-inline-detail hidden";
  const detailItems=[
   ["RFQ reference",q.id],["Buyer company",q.buyer_company],["Contact person",q.contact_name],["Email",q.email],
   ["Destination country",q.destination_country],["Product",q.product_required],["HS Code",q.hs_code],
   ["Quantity",q.quantity],["Target delivery",q.target_timeline],["Incoterms",q.incoterms],
   ["Specifications",q.specifications],["Submitted",q.created_at?new Date(q.created_at).toLocaleString():""]
  ].filter(item=>item[1]!==null&&item[1]!==undefined&&String(item[1]).trim()!=="");
  detailItems.forEach(([label,value])=>{
   const line=document.createElement("p");
   const strong=document.createElement("strong");strong.textContent=label+": ";
   line.append(strong,document.createTextNode(String(value)));detailPanel.appendChild(line);
  });
  if(q.id){
   const copyReference=document.createElement("button");
   copyReference.type="button";copyReference.className="button secondary match-button";
   copyReference.textContent="Copy RFQ reference";
   copyReference.addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(q.id);copyReference.textContent="Reference copied";}
    catch{copyReference.textContent="Copy unavailable — select the reference above";}
   });
   detailPanel.appendChild(copyReference);
  }
  if(q.email){
   const emailLink=document.createElement("a");emailLink.className="button";emailLink.href="mailto:"+encodeURIComponent(q.email)+"?subject="+encodeURIComponent("Nusantara Export Hub — "+(q.product_required||"Your quotation request"));
   emailLink.textContent="Reply to buyer by email";detailPanel.appendChild(emailLink);
  }
  detailButton.addEventListener("click",()=>{
   const opening=detailPanel.classList.contains("hidden");
   detailPanel.classList.toggle("hidden",!opening);
   detailButton.textContent=opening?"Hide details":"View details";
  });
  matchTd.appendChild(detailButton);matchTd.appendChild(detailPanel);
  const matchButton=document.createElement("button");matchButton.type="button";matchButton.className="button match-button";matchButton.style.marginTop="8px";matchButton.textContent="Find suppliers";
  matchButton.addEventListener("click",()=>showMatches(q, tr, matchButton));matchTd.appendChild(matchButton);tr.appendChild(matchTd);rows.appendChild(tr);
 }
 if(!filtered.length){const tr=document.createElement("tr"),td=addCell(tr,"No buyer requests match this filter.");td.colSpan=8;rows.appendChild(tr);}
 $("rfq-result-count").textContent=filtered.length+" of "+rfqRecords.length+" request(s) shown.";
}
async function loadRfqs(){
 try{
  const j=await api("GET",null,"rfqs");rfqRecords=j.rfqs||[];overviewLoaded.rfqs=true;
  updateRfqSummary();updateOverviewSummary();renderRfqs();
  note("admin-note",rfqRecords.length+" buyer RFQ record(s) loaded from Supabase.");
 }catch(err){overviewLoaded.rfqs=false;updateOverviewSummary();note("admin-note","RFQ: "+err.message);}
}
async function updateRfq(id,status,select){
 select.disabled=true;
 try{
  const updateResult=await api("POST",{action:"update_rfq",id,status});
  const refreshed=await api("GET",null,"rfqs");
  rfqRecords=refreshed.rfqs||[];
  const saved=rfqRecords.find(q=>q.id===id);
  if(!saved||saved.status!==status)throw new Error("Supabase has not confirmed the new status. Please refresh and try again.");
  updateRfqSummary();renderRfqs();
  const notification=updateResult.notification||{};
  if(notification.status==="sent"){
   note("admin-note","RFQ status saved and verified in Supabase: "+status+". Buyer notification email sent.");
  }else if(notification.status==="not_configured"){
   note("admin-note","RFQ status saved: "+status+". Buyer email notification is pending SMTP setup in Supabase Edge Function secrets.");
  }else if(notification.status==="failed"){
   note("admin-note","RFQ status saved: "+status+". Buyer email could not be sent. Check SMTP secrets and delivery logs.");
  }else if(notification.status==="skipped"){
   note("admin-note","RFQ status saved: "+status+". Email was not sent: "+(notification.message||"buyer email unavailable"));
  }else{
   note("admin-note","RFQ status saved and verified in Supabase: "+status+".");
  }
 }catch(err){note("admin-note",err.message);await loadRfqs();}
 finally{if(select.isConnected)select.disabled=false;}
}

async function showMatches(rfq, row, button){
 const existing=row.nextElementSibling;
 if(existing&&existing.classList.contains("match-detail-row")){existing.remove();button.textContent="Find suppliers";return;}
 button.disabled=true;button.textContent="Matching...";
 try{
  await matchingApi("POST",{action:"run_matching",rfq_id:rfq.id});
  const result=await matchingApi("GET",null,rfq.id);
  const detail=document.createElement("tr");detail.className="match-detail-row";
  const cell=document.createElement("td");cell.colSpan=8;
  const wrap=document.createElement("div");wrap.className="match-detail";
  const heading=document.createElement("h3");heading.textContent="Suggested suppliers for "+(rfq.product_required||"this request");wrap.appendChild(heading);
  const disclaimer=document.createElement("p");disclaimer.className="match-disclaimer";disclaimer.textContent="Preliminary recommendations based on product keywords and available supplier records. Verify specifications, certifications, stock and delivery capacity before introducing a supplier.";wrap.appendChild(disclaimer);
  const matches=result.matches||[];
  if(!matches.length){const empty=document.createElement("p");empty.textContent="No verified supplier matched the product keywords. Add structured product profiles or review supplier descriptions.";wrap.appendChild(empty);}
  matches.forEach(m=>{
   const card=document.createElement("div");card.className="match-card";
   const producer=m.producers||{};
   const title=document.createElement("strong");title.textContent=producer.business_name||"Verified producer";card.appendChild(title);
   const region=document.createElement("small");region.textContent=producer.regency_city||"Region not recorded";card.appendChild(region);
   const scoreMatch=String(m.match_notes||"").match(/Preliminary match score:\s*(\d+)\/100/i);
   if(scoreMatch){const score=document.createElement("strong");score.className="match-score";score.textContent="Match score: "+scoreMatch[1]+"/100";score.title="Weighted product-keyword and specification relevance; not a probability of successful fulfillment.";card.appendChild(score);}
   const notes=document.createElement("p");notes.textContent=m.match_notes||"No matching notes.";card.appendChild(notes);
   const status=document.createElement("select");status.className="admin-select";
   [["suggested","Suggested"],["contacted","Contacted"],["accepted","Accepted"],["declined","Declined"]].forEach(([v,label])=>{const opt=document.createElement("option");opt.value=v;opt.textContent=label;status.appendChild(opt);});
   status.value=m.status||"suggested";
   status.addEventListener("change",async()=>{status.disabled=true;try{await matchingApi("POST",{action:"update_match",id:m.id,status:status.value});note("admin-note","Supplier match updated: "+status.options[status.selectedIndex].text+".");}catch(err){note("admin-note",err.message);status.value=m.status||"suggested";}finally{status.disabled=false;}});
   card.appendChild(status);wrap.appendChild(card);
  });
  cell.appendChild(wrap);detail.appendChild(cell);row.after(detail);
  button.textContent="Hide matches";
  note("admin-note",matches.length+" supplier match(es) saved for this RFQ.");
 }catch(err){note("admin-note","Matching failed: "+err.message);}
 finally{button.disabled=false;}
}
$("rfq-search").addEventListener("input",renderRfqs);
$("rfq-status-filter").addEventListener("change",renderRfqs);
$("tab-producers").addEventListener("click",()=>{ $("supply-panel").classList.add("hidden");$("producer-panel").classList.remove("hidden");$("rfq-panel").classList.add("hidden");$("product-panel").classList.add("hidden");$("tab-producers").classList.add("active");$("tab-rfqs").classList.remove("active");$("tab-products").classList.remove("active");});
$("tab-rfqs").addEventListener("click",()=>{ $("supply-panel").classList.add("hidden");$("rfq-panel").classList.remove("hidden");$("producer-panel").classList.add("hidden");$("product-panel").classList.add("hidden");$("tab-rfqs").classList.add("active");$("tab-producers").classList.remove("active");$("tab-products").classList.remove("active");loadRfqs();});
$("tab-products").addEventListener("click",()=>{ $("supply-panel").classList.add("hidden");$("product-panel").classList.remove("hidden");$("producer-panel").classList.add("hidden");$("rfq-panel").classList.add("hidden");$("tab-products").classList.add("active");$("tab-producers").classList.remove("active");$("tab-rfqs").classList.remove("active");loadProducts();});
$("refresh").addEventListener("click",()=>Promise.all([loadProducers(),loadRfqs(),$("product-panel").classList.contains("hidden")?Promise.resolve():loadProducts(),$("supply-panel").classList.contains("hidden")?Promise.resolve():loadSupplyShipments()]));
$("logout").addEventListener("click",()=>{accessToken=null;$("dashboard").classList.add("hidden");$("login-panel").classList.remove("hidden");$("login-form").reset();note("login-note","Signed out.");});


async function supplyApi(method="GET",body=null){
 const r=await fetch(SUPPLY_CHAIN_ENDPOINT,{method,headers:{apikey:KEY,Authorization:"Bearer "+accessToken,"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});
 const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error(j.error||"Supply Chain request failed.");return j;
}
const supplyStageNames={sourcing:"Sourcing",collection:"Collection",processing:"Processing",quality_check:"Quality check",warehouse:"Warehouse",export_documents:"Export documents",customs:"Customs",in_transit:"In transit",arrived:"Arrived",delivered:"Delivered",exception:"Exception"};
function updateSupplySummary(){
 $("kpi-supply-total").textContent=String(supplyShipments.length);
 $("kpi-supply-progress").textContent=String(supplyShipments.filter(s=>s.shipment_status==="in_progress").length);
 $("kpi-supply-transit").textContent=String(supplyShipments.filter(s=>s.current_stage==="in_transit").length);
 $("kpi-supply-completed").textContent=String(supplyShipments.filter(s=>s.shipment_status==="completed").length);
}
function renderSupplyShipments(){
 const rows=$("supply-rows");rows.replaceChildren();
 const query=($("supply-search").value||"").trim().toLowerCase();
 const filtered=supplyShipments.filter(s=>[s.tracking_code,s.product_name,s.producer_name,s.origin_regency_city,s.destination_country,s.batch_code].filter(Boolean).join(" ").toLowerCase().includes(query));
 filtered.forEach(s=>{
  const tr=document.createElement("tr");
  const code=document.createElement("td"),strong=document.createElement("strong");strong.className="supply-code";strong.textContent=s.tracking_code;code.appendChild(strong);tr.appendChild(code);
  addCell(tr,[s.product_name,s.producer_name].filter(Boolean).join(" · "));
  addCell(tr,[s.origin_regency_city||"Indonesia",s.destination_country].join(" → "));
  addCell(tr,[s.quantity,s.unit].filter(Boolean).join(" "));
  addCell(tr,supplyStageNames[s.current_stage]||s.current_stage);
  addCell(tr,(s.shipment_status||"in_progress").replaceAll("_"," "));
  addCell(tr,s.estimated_arrival?new Date(s.estimated_arrival+"T00:00:00").toLocaleDateString():"—");
  const td=document.createElement("td");
  const link=document.createElement("a");link.className="button match-button";link.target="_blank";link.rel="noopener noreferrer";link.href="supply-chain.html?code="+encodeURIComponent(s.tracking_code);link.textContent="Open tracking";td.appendChild(link);
  const copy=document.createElement("button");copy.type="button";copy.className="button secondary match-button";copy.style.marginTop="5px";copy.textContent="Copy link";
  copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText(new URL(link.href,window.location.href).href);copy.textContent="Copied";}catch{copy.textContent="Copy unavailable";}});
  td.appendChild(document.createElement("br"));td.appendChild(copy);tr.appendChild(td);rows.appendChild(tr);
 });
 if(!filtered.length){const tr=document.createElement("tr"),td=addCell(tr,"No shipments match this search.");td.colSpan=8;rows.appendChild(tr);}
 $("supply-result-count").textContent=filtered.length+" of "+supplyShipments.length+" shipment(s) shown.";
 const select=$("supply-event-shipment"),chosen=select.value;select.replaceChildren();
 const blank=document.createElement("option");blank.value="";blank.textContent="Select shipment";select.appendChild(blank);
 supplyShipments.forEach(s=>{const opt=document.createElement("option");opt.value=s.id;opt.textContent=s.tracking_code+" — "+s.product_name+" → "+s.destination_country;select.appendChild(opt);});
 if(supplyShipments.some(s=>s.id===chosen))select.value=chosen;
}
async function loadSupplyShipments(){
 note("admin-note","Loading supply chain shipments...");
 try{const j=await supplyApi("GET");supplyShipments=j.shipments||[];overviewLoaded.shipments=true;updateSupplySummary();updateOverviewSummary();renderSupplyShipments();note("admin-note",supplyShipments.length+" shipment(s) loaded.");}
 catch(err){overviewLoaded.shipments=false;updateOverviewSummary();note("admin-note","Supply Chain: "+err.message);$("supply-result-count").textContent="Could not load shipment records.";}
}
$("supply-create-form").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,button=form.querySelector("button[type=submit]");
 if(!form.reportValidity())return;button.disabled=true;button.textContent="Creating...";
 $("supply-create-note").textContent="Saving shipment...";
 try{
  const data=Object.fromEntries(new FormData(form).entries());
  const result=await supplyApi("POST",{action:"create_shipment",...data});
  const code=result.shipment.tracking_code;
  $("supply-create-note").replaceChildren(document.createTextNode("Shipment saved. Tracking code: "));
  const strong=document.createElement("strong");strong.className="supply-code";strong.textContent=code;$("supply-create-note").appendChild(strong);
  const link=document.createElement("a");link.href=result.tracking_url;link.target="_blank";link.rel="noopener noreferrer";link.className="button";link.style.marginLeft="10px";link.textContent="Open buyer tracking";$("supply-create-note").appendChild(link);
  form.reset();await loadSupplyShipments();
 }catch(err){$("supply-create-note").textContent="Could not create shipment: "+err.message;}
 finally{button.disabled=false;button.textContent="Create shipment & generate tracking code";}
});
$("supply-event-form").addEventListener("submit",async e=>{
 e.preventDefault();const form=e.currentTarget,button=form.querySelector("button[type=submit]");
 if(!form.reportValidity())return;button.disabled=true;button.textContent="Saving...";
 $("supply-event-note").textContent="Saving shipment milestone...";
 try{
  const data=Object.fromEntries(new FormData(form).entries());
  data.is_public=form.elements.is_public.checked;
  if(data.occurred_at)data.occurred_at=new Date(data.occurred_at).toISOString();
  const r=await supplyApi("POST",{action:"add_event",...data});
  $("supply-event-note").textContent="Milestone saved: "+(supplyStageNames[r.event.stage]||r.event.stage)+". Shipment status updated.";
  const publicToggle=form.elements.is_public.checked;form.reset();form.elements.is_public.checked=publicToggle;await loadSupplyShipments();
 }catch(err){$("supply-event-note").textContent="Could not save milestone: "+err.message;}
 finally{button.disabled=false;button.textContent="Save shipment milestone";}
});
$("supply-search").addEventListener("input",renderSupplyShipments);
$("supply-refresh").addEventListener("click",loadSupplyShipments);
$("tab-supply").addEventListener("click",()=>{
 $("supply-panel").classList.remove("hidden");
 ["producer-panel","rfq-panel","product-panel"].forEach(id=>$(id).classList.add("hidden"));
 ["tab-producers","tab-rfqs","tab-products"].forEach(id=>$(id).classList.remove("active"));
 $("tab-supply").classList.add("active");loadSupplyShipments();
});
