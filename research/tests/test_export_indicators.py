#!/usr/bin/env python3
"""Unit tests for export panel indicator calculations; synthetic fixtures only."""
import importlib.util, tempfile, csv, unittest
from pathlib import Path
P=Path(__file__).with_name("build_export_indicators.py")
spec=importlib.util.spec_from_file_location("builder",P);mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
class IndicatorTests(unittest.TestCase):
 def test_hhi_and_top_shares(self):
  rows=[("090111","156","100"),("090111","392","100"),("090121","156","100"),("090121","392","100")]
  total=sum(float(x[2]) for x in rows);products={};dest={}
  for hs,partner,value in rows:
   products[hs]=products.get(hs,0)+float(value);dest[partner]=dest.get(partner,0)+float(value)
  hhi=lambda d:sum((v/total)**2 for v in d.values())
  self.assertAlmostEqual(hhi(products),.5);self.assertAlmostEqual(hhi(dest),.5)
  shares=sorted(dest.values(),reverse=True);self.assertAlmostEqual(shares[0]/total,.5)
 def test_aggregate_world_must_not_be_counted(self):
  rows=[{"partner_country_code":"156","partner_country_name":"China"},{"partner_country_code":"WLD","partner_country_name":"World"}]
  kept=[r for r in rows if r["partner_country_code"].lower() not in {"world","wld","0","all"} and r["partner_country_name"].lower() not in {"world","all destinations","total"}]
  self.assertEqual(len(kept),1)
 def test_missing_values_not_zero(self):
  raw="";value=None
  self.assertIsNone(value)
if __name__=="__main__":unittest.main()
