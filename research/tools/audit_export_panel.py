#!/usr/bin/env python3
"""Reproducible structural audit for a province-HS-destination-year export panel.
Standard library only. Does not impute, harmonise, estimate RCA or infer causality.
"""
import argparse,csv,json,hashlib,math
from collections import Counter
from pathlib import Path
REQ=["reference_year","province_code","province_name","hs_code","hs_revision","partner_country_code","partner_country_name","trade_flow","trade_value_usd","source_publisher","source_release","source_url","source_retrieved_at","data_status"]
KEY=["reference_year","province_code","hs_code","hs_revision","partner_country_code","trade_flow","source_release"]
def main():
 p=argparse.ArgumentParser();p.add_argument("csv_file");p.add_argument("--output",default="panel_audit.json");a=p.parse_args()
 path=Path(a.csv_file);raw=path.read_bytes();digest=hashlib.sha256(raw).hexdigest()
 with path.open(encoding="utf-8-sig",newline="") as f:
  reader=csv.DictReader(f);headers=reader.fieldnames or [];rows=list(reader)
 missing=[x for x in REQ if x not in headers];issues=[];seen=Counter();years=[];provs=set();hs=set();partners=set();flows=Counter();nulls=Counter();bad_values=[];bad_hs=[];bad_year=[];empty_keys=[];bad_weight=[]
 if len(headers)!=len(set(headers)):issues.append({"severity":"blocker","code":"DUPLICATE_HEADERS"})
 if missing:issues.append({"severity":"blocker","code":"MISSING_COLUMNS","fields":missing})
 for n,r in enumerate(rows,2):
  key=tuple((r.get(k) or "").strip() for k in KEY)
  if any(not x for x in key):
   empty_keys.append(n)
  else: seen[key]+=1
  try:
   y=int((r.get("reference_year") or "").strip())
   if not 1960<=y<=2100:raise ValueError()
   years.append(y)
  except:bad_year.append(n)
  for k in ("province_code","hs_code","partner_country_code","hs_revision","source_release"):
   if not (r.get(k) or "").strip():empty_keys.append(n);break
  code=(r.get("hs_code") or "").strip()
  if code and (not code.isdigit() or len(code) not in (2,4,6,8,10,12)):bad_hs.append(n)
  v=(r.get("trade_value_usd") or "").strip()
  if v:
   try:
    z=float(v)
    if not math.isfinite(z) or z<0:raise ValueError()
   except:bad_values.append(n)
  else:nulls["trade_value_usd"]+=1
  w=(r.get("netweight_kg") or "").strip()
  if w:
   try:
    z=float(w)
    if not math.isfinite(z) or z<0:raise ValueError()
   except:bad_weight.append(n)
  else:nulls["netweight_kg"]+=1
  if (r.get("trade_flow") or "").strip()!="export":flows[r.get("trade_flow","")]+=1
  provs.add((r.get("province_code") or "").strip());hs.add(code);partners.add((r.get("partner_country_code") or "").strip())
 dups=sum(c-1 for c in seen.values() if c>1)
 if dups:issues.append({"severity":"blocker","code":"DUPLICATE_NATURAL_KEYS","duplicate_rows":dups})
 if empty_keys:issues.append({"severity":"blocker","code":"EMPTY_NATURAL_KEY_FIELDS","rows":sorted(set(empty_keys))[:100],"count":len(set(empty_keys))})
 if bad_year:issues.append({"severity":"error","code":"INVALID_YEAR","rows":bad_year[:100],"count":len(bad_year)})
 if bad_hs:issues.append({"severity":"error","code":"INVALID_HS_CODE","rows":bad_hs[:100],"count":len(bad_hs)})
 if bad_values:issues.append({"severity":"error","code":"INVALID_TRADE_VALUE_USD","rows":bad_values[:100],"count":len(bad_values)})
 if bad_weight:issues.append({"severity":"error","code":"INVALID_NETWEIGHT_KG","rows":bad_weight[:100],"count":len(bad_weight)})
 if flows:issues.append({"severity":"warning","code":"NON_EXPORT_FLOWS_PRESENT","flows":dict(flows)})
 if not rows:issues.append({"severity":"blocker","code":"EMPTY_DATASET"})
 report={"audit_version":"1.1","file":path.name,"sha256":digest,"rows":len(rows),"years":{"min":min(years) if years else None,"max":max(years) if years else None,"distinct":len(set(years))},"distinct_provinces":len(provs-{"","None"}),"distinct_hs_codes":len(hs-{"","None"}),"distinct_destinations":len(partners-{"","None"}),"missing_values":dict(nulls),"duplicate_natural_key_rows":dups,"issues":issues,"research_status":"BLOCKED_PENDING_REVIEW" if any(i["severity"] in ("blocker","error") for i in issues) else "AUDIT_ONLY_NOT_RESEARCH_READY","limitations":["No zero imputation","No HS/province concordance applied","No aggregate-vs-detail reconciliation","No RCA or causal estimates computed","Source licence and release status require human verification","Warning-free structural audit is not evidence of empirical or journal readiness"]}
 Path(a.output).write_text(json.dumps(report,indent=2),encoding="utf-8");print(json.dumps(report,indent=2))
if __name__=="__main__":main()
