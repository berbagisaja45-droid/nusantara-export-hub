import { assertEquals, assertThrows } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { normalizeCsv, parseCsv, validateRows } from "./index.ts";

Deno.test("CSV parser handles quoted commas, escaped quotes and CRLF", () => {
  assertEquals(parseCsv('a,b\r\n"coffee, arabica","said ""hello"""\r\n'), [
    ["a", "b"], ["coffee, arabica", 'said "hello"']
  ]);
});

Deno.test("normalizer preserves leading zeros in HS codes", () => {
  const rows = normalizeCsv("reporter_code,partner_code,period_year,hs_code,hs_revision,trade_flow,trade_value_usd\nIDN,WLD,2024,090111,H S 2022,export,1250");
  const checked = validateRows(rows);
  assertEquals(checked.observations[0].hs_code, "090111");
});

Deno.test("rejects invalid HS code and negative trade values", () => {
  const rows = normalizeCsv("reporter_code,partner_code,period_year,hs_code,hs_revision,trade_flow,trade_value_usd\nIDN,WLD,2024,90111,HS2022,export,-10");
  const checked = validateRows(rows);
  assertEquals(checked.issues.map((issue) => issue.issue_code), ["HS_CODE_INVALID", "NUMERIC_INVALID"]);
});

Deno.test("rejects duplicate natural keys within one file", () => {
  const rows = normalizeCsv("reporter_code,partner_code,period_year,hs_code,hs_revision,trade_flow,trade_value_usd\nIDN,WLD,2024,090111,HS2022,export,10\nIDN,WLD,2024,090111,HS2022,export,20");
  const checked = validateRows(rows);
  assertEquals(checked.observations.length, 1);
  assertEquals(checked.issues[0].issue_code, "DUPLICATE_NATURAL_KEY");
});

Deno.test("rejects malformed CSV quoting", () => {
  assertThrows(() => parseCsv('a,b\n"unterminated,x'));
});
