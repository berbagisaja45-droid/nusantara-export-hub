#!/usr/bin/env python3
"""Audit a province-HS-destination-year export panel. No imputation or estimation.
Standard-library only. Example template rows must be replaced before use.
"""
import argparse,csv,json,hashlib
from collections import Counter
from pathlib import Path
REQ=["reference_year","province_code","province_name","hs_code","hs_revision","partner_country_code","partner_country_name","trade_flow","trade_value_usd","source_publisher","source_release","source_url","source_retrieved_at","data_status"]
KEY=["reference_year","province_code","hs_code","hs_revision","partner_country_code","trade_flow","source_release"]
def main():
 p=argparse.ArgumentParser();p.add_argument("csv_file");p.add_argument("--output",default="panel_audit.json");a=p.parse_args()
 path=Path(a.csv_file);raw=path.read_bytes();digest=hashlib.sha256(raw).hexdigest()
 with path.open(encoding="utf-8-sig",newline="") as f:
  reader=csv.DictReader(f);headers=reader.fieldnames or [];rows=list(reader)
 missing=[x for x in REQ if x not in headers];issues=[];seen=Counter();years=[];provs=set();hs=set();partners=set();flows=Counter();nulls=Counter();bad_values=0;bad_hs=0
 if missing: issues.append({"severity":"blocker","code":"MISSING_COLUMNS","fields":missing})
 for n,r in enumerate(rows,2):
  key=tuple((r.get(k) or "").strip() for k in KEY);seen[key]+=1
  try: years.append(int(r.get("reference_year","")))
  except: issues.append({"severity":"error","code":"INVALID_YEAR","row":n})
  for k in ("province_code","hs_code","partner_country_code","hs_revision","source_release"):
   if not (r.get(k) or "").strip(): issues.append({"severity":"error","code":"EMPTY_KEY_FIELD","field":k,"row":n})
  code=(r.get("hs_code") or "").strip()
  if code and (not code.isdigit() or len(code) not in (2,4,6,8,10,12)): bad_hs+=1
  v=(r.get("trade_value_usd") or "").strip()
  if v:
   try:
    if float(v)<0: raise ValueError()
   except: bad_values+=1
  else: nulls["trade_value_usd"]+=1
  if not (r.get("netweight_kg") or "").strip(): nulls["netweight_kg"]+=1
  provs.add(r.get("province_code",""));hs.add(code);partners.add(r.get("partner_country_code",""));flows[r.get("trade_flow","")]+=1
 dups=sum(c-1 for c in seen.values() if c>1)
 if dups: issues.append({"severity":"blocker","code":"DUPLICATE_NATURAL_KEYS","duplicate_rows":dups})
 if bad_hs: issues.append({"severity":"error","code":"INVALID_HS_CODE","rows":bad_hs})
 if bad_values: issues.append({"severity":"error","code":"INVALID_TRADE_VALUE_USD","rows":bad_values})
 if any(x not in ("export",) for x in flows if x): issues.append({"severity":"warning","code":"NON_EXPORT_FLOWS_PRESENT","flows":dict(flows)})
 report={"audit_version":"1.0","file":path.name,"sha256":digest,"rows":len(rows),"years":{"min":min(years) if years else None,"max":max(years) if years else None,"distinct":len(set(years))},"distinct_provinces":len(provs-{"","None"}),"distinct_hs_codes":len(hs-{"","None"}),"distinct_destinations":len(partners-{"","None"}),"missing_values":dict(nulls),"duplicate_natural_key_rows":dups,"issues":issues,"research_status":"BLOCKED_PENDING_REVIEW" if any(i["severity"]=="blocker" for i in issues) else "AUDIT_ONLY_NOT_RESEARCH_READY","limitations":["No zero imputation","No HS/province concordance applied","No aggregate-vs-detail reconciliation","No RCA or causal estimates computed","Source licence and release status require human verification"]}
 Path(a.output).write_text(json.dumps(report,indent=2),encoding="utf-8");print(json.dumps(report,indent=2))
if __name__=="__main__":main()
