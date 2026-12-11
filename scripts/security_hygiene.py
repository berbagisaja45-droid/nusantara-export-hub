#!/usr/bin/env python3
"""Security hygiene checks for public GitHub Pages assets."""
from pathlib import Path
import re
import sys

ROOT = Path("web")
ERRORS = []
PROTECTED = ("admin.html", "trade-data-ingestion.html", "reset-password.html")

for name in PROTECTED:
    path = ROOT / name
    if not path.exists():
        ERRORS.append(f"Missing protected page: {name}")
        continue
    source = path.read_text(encoding="utf-8").lower()
    if not re.search(r'<meta\\s+name=["\\']robots["\\']\\s+content=["\\'][^"\\']*noindex', source):
        ERRORS.append(f"{name}: missing robots noindex directive")
    if 'name="referrer"' not in source or "strict-origin-when-cross-origin" not in source:
        ERRORS.append(f"{name}: missing strict referrer policy")
    
admin = (ROOT / "admin.html").read_text(encoding="utf-8") if (ROOT / "admin.html").exists() else ""
if re.search(r'name=["\\']email["\\'][^>]*\\bvalue=["\\']', admin, re.I):
    ERRORS.append("admin.html: administrator email must not be prefilled")

# Browser-delivered assets may contain publishable/anon keys, but never privileged secrets.
for path in ROOT.rglob("*"):
    if not path.is_file() or path.suffix.lower() not in {".html", ".js", ".json", ".css"}:
        continue
    try:
        source = path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        continue
    if re.search(r'sb_secret_[A-Za-z0-9_-]{12,}', source):
        ERRORS.append(f"{path}: Supabase secret key pattern found in browser asset")
    if re.search(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----', source):
        ERRORS.append(f"{path}: private-key material found in browser asset")
    if re.search(r'(?i)service_role\\s*[:=]\\s*["\\'][^"\\']{20,}', source):
        ERRORS.append(f"{path}: possible service-role credential assignment")

if ERRORS:
    print("\\n".join(ERRORS))
    print(f"\\nSecurity hygiene check failed: {len(ERRORS)} issue(s).")
    sys.exit(1)
print("Security hygiene passed: protected pages are noindex, admin identity is not prefilled, and no privileged-key patterns were detected.")
