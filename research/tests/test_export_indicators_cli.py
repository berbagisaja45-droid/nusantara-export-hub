#!/usr/bin/env python3
"""Integration tests for the export indicator CLI. All records are synthetic fixtures."""
import csv, json, subprocess, sys, tempfile, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
SCRIPT=ROOT/"research/tools/build_export_indicators.py"
FIELDS=["reference_year","province_code","province_name","hs_code","hs_revision","partner_country_code","partner_country_name","trade_flow","trade_value_usd","netweight_kg","source_publisher","source_release","source_url","source_retrieved_at","data_status"]
class BuilderCLITests(unittest.TestCase):
 def run_builder(self,rows,level=6):
  with tempfile.TemporaryDirectory() as td:
   src=Path(td)/"input.csv";out=Path(td)/"out.json"
   with src.open("w",newline="",encoding="utf-8") as f:
    w=csv.DictWriter(f,fieldnames=FIELDS);w.writeheader();w.writerows(rows)
   p=subprocess.run([sys.executable,str(SCRIPT),str(src),"--output",str(out),"--hs-level",str(level)],capture_output=True,text=True)
   self.assertEqual(p.returncode,0,p.stderr)
   return json.loads(out.read_text())
 def row(self,hs,partner,value,year="2024",flow="export",release="BPS-2024"):
  return dict(reference_year=year,province_code="13",province_name="Sumatera Barat",hs_code=hs,hs_revision="BTKI-2022",partner_country_code=partner,partner_country_name={"156":"China","392":"Japan","WLD":"World"}.get(partner,partner),trade_flow=flow,trade_value_usd=str(value),netweight_kg="100",source_publisher="BPS",source_release=release,source_url="https://bps.go.id",source_retrieved_at="2027-01-02T00:00:00Z",data_status="FINAL")
 def test_balanced_two_product_two_destination(self):
  d=self.run_builder([self.row("090111","156",100),self.row("090111","392",100),self.row("090121","156",100),self.row("090121","392",100)])
  x=d["indicators"][0];self.assertAlmostEqual(x["product_hhi"],.5);self.assertAlmostEqual(x["destination_hhi"],.5);self.assertAlmostEqual(x["top1_destination_share"],.5);self.assertEqual(x["distinct_products"],2)
 def test_world_aggregate_excluded(self):
  d=self.run_builder([self.row("090111","156",100),self.row("090111","WLD",1000)])
  self.assertEqual(d["indicators"][0]["total_exports_usd"],100);self.assertEqual(d["excluded_rows"]["aggregate_partner_rows"],1)
 def test_non_export_excluded(self):
  d=self.run_builder([self.row("090111","156",100),self.row("090111","392",999,flow="import")])
  self.assertEqual(d["indicators"][0]["total_exports_usd"],100);self.assertEqual(d["excluded_rows"]["non_export_rows"],1)
 def test_hs_level_filter(self):
  d=self.run_builder([self.row("09","156",100),self.row("090111","392",100)],level=6)
  self.assertEqual(d["indicators"][0]["total_exports_usd"],100);self.assertEqual(d["excluded_rows"]["wrong_hs_level"],1)
 def test_missing_value_excluded_not_zero_filled(self):
  d=self.run_builder([self.row("090111","156",""),self.row("090111","392",100)])
  self.assertEqual(d["indicators"][0]["total_exports_usd"],100);self.assertEqual(d["excluded_rows"]["invalid_or_missing_values"],1)
 def test_separate_release_groups_not_pooled(self):
  d=self.run_builder([self.row("090111","156",100,release="R1"),self.row("090121","156",300,release="R2")])
  self.assertEqual(len(d["indicators"]),2)
if __name__=="__main__":unittest.main()
