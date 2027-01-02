#!/usr/bin/env python3
"""Derive descriptive export diversification indicators from an audited CSV panel.
No imputation, no causal estimation, and no RCA without valid national denominators.
"""
import argparse,csv,json,hashlib,math
from collections import defaultdict
from pathlib import Path

def read_rows(path):
 with path.open(encoding="utf-8-sig",newline="") as f:
  return list(csv.DictReader(f))
def main():
 ap=argparse.ArgumentParser();ap.add_argument("csv_file");ap.add_argument("--output",default="export_indicators.json");ap.add_argument("--hs-level",type=int,choices=(2,4,6,8,10,12),default=6);a=ap.parse_args()
 path=Path(a.csv_file);raw=path.read_bytes();rows=read_rows(path);groups=defaultdict(lambda:{"products":defaultdict(float),"destinations":defaultdict(float),"total":0.0,"top":defaultdict(float)})
 excluded={"aggregate_partner_rows":0,"invalid_or_missing_values":0,"non_export_rows":0,"wrong_hs_level":0}
 for r in rows:
  if (r.get("trade_flow") or "").strip().lower()!="export":excluded["non_export_rows"]+=1;continue
  partner=(r.get("partner_country_code") or "").strip().lower()
  pname=(r.get("partner_country_name") or "").strip().lower()
  if partner in {"world","wld","0","all"} or pname in {"world","all destinations","total"}:excluded["aggregate_partner_rows"]+=1;continue
  hs=(r.get("hs_code") or "").strip()
  if len(hs)!=a.hs_level or not hs.isdigit():excluded["wrong_hs_level"]+=1;continue
  try:v=float(r.get("trade_value_usd",""))
  except:excluded["invalid_or_missing_values"]+=1;continue
  if not math.isfinite(v) or v<0:excluded["invalid_or_missing_values"]+=1;continue
  year=(r.get("reference_year") or "").strip();prov=(r.get("province_code") or "").strip();rev=(r.get("hs_revision") or "").strip();release=(r.get("source_release") or "").strip()
  if not all((year,prov,rev,release)):excluded["invalid_or_missing_values"]+=1;continue
  k=(prov,year,rev,release);g=groups[k];g["total"]+=v;g["products"][hs]+=v;g["destinations"][partner]+=v
 def hhi(d,total):
  return sum((x/total)**2 for x in d.values()) if total>0 else None
 output=[]
 for (prov,year,rev,release),g in sorted(groups.items()):
  total=g["total"];top=sorted(g["destinations"].values(),reverse=True)
  output.append({"province_code":prov,"year":int(year),"hs_revision":rev,"source_release":release,"total_exports_usd":round(total,2),"distinct_products":len(g["products"]),"distinct_destinations":len(g["destinations"]),"product_hhi":hhi(g["products"],total),"destination_hhi":hhi(g["destinations"],total),"top1_destination_share":top[0]/total if top and total else None,"top5_destination_share":sum(top[:5])/total if total else None})
 output.sort(key=lambda x:(x["province_code"],x["year"],x["hs_revision"],x["source_release"]))
 report={"tool_version":"1.0","input_file":path.name,"input_sha256":hashlib.sha256(raw).hexdigest(),"input_rows":len(rows),"analysis_rows":len(output),"hs_level":a.hs_level,"excluded_rows":excluded,"indicators":output,"interpretation_limits":["HHI uses detailed destination rows only; World/aggregate partner rows are excluded.","Values are not comparable across HS revisions or source releases without harmonisation and release selection.","A missing destination row is not assumed to be zero.","No RCA is calculated because this input does not guarantee valid national and provincial denominators.","These are descriptive indicators, not causal estimates."]}
 Path(a.output).write_text(json.dumps(report,indent=2),encoding="utf-8");print(json.dumps({k:v for k,v in report.items() if k!="indicators"}|{"indicator_preview":output[:5]},indent=2))
if __name__=="__main__":main()
