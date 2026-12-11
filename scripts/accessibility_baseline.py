#!/usr/bin/env python3
"""Audit baseline accessibility and document metadata across public HTML pages."""
from html.parser import HTMLParser
from pathlib import Path
import sys

ROOT = Path("web")
ERRORS = []
WARNINGS = []

class PageAudit(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.lang = None
        self.title = False
        self.description = False
        self.viewport = False
        self.images = []
        self.blank_links = []
        self.ids = set()
        self.duplicates = set()
        self.in_title = False
        self.title_text = ""

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang")
        if tag == "title":
            self.in_title = True
        if tag == "meta":
            name = (a.get("name") or "").lower()
            if name == "description" and a.get("content", "").strip():
                self.description = True
            if name == "viewport" and a.get("content", "").strip():
                self.viewport = True
        if tag == "img":
            self.images.append(a.get("alt"))
        if tag == "a" and a.get("target", "").lower() == "_blank":
            rel = set((a.get("rel") or "").lower().split())
            if not {"noopener", "noreferrer"}.intersection(rel):
                self.blank_links.append(a.get("href", "(unknown destination)"))
        ident = a.get("id")
        if ident:
            if ident in self.ids:
                self.duplicates.add(ident)
            self.ids.add(ident)

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False

    def handle_data(self, data):
        if self.in_title and data.strip():
            self.title_text += data.strip()

pages = sorted(ROOT.rglob("*.html"))
for path in pages:
    audit = PageAudit(path)
    try:
        audit.feed(path.read_text(encoding="utf-8"))
    except Exception as exc:
        ERRORS.append(f"{path.relative_to(ROOT)}: HTML parse error: {exc}")
        continue
    rel = path.relative_to(ROOT)
    if not audit.lang:
        ERRORS.append(f"{rel}: missing html lang attribute")
    if not audit.title_text.strip():
        ERRORS.append(f"{rel}: missing descriptive title")
    if not audit.description:
        WARNINGS.append(f"{rel}: missing meta description")
    if not audit.viewport:
        ERRORS.append(f"{rel}: missing responsive viewport")
    for index, alt in enumerate(audit.images, 1):
        if alt is None:
            WARNINGS.append(f"{rel}: image #{index} has no alt attribute")
    for href in audit.blank_links:
        WARNINGS.append(f"{rel}: target=_blank link lacks noopener/noreferrer ({href})")
    for ident in sorted(audit.duplicates):
        ERRORS.append(f"{rel}: duplicate id '{ident}'")

print(f"Audited {len(pages)} HTML pages.")
for item in WARNINGS:
    print("WARNING:", item)
for item in ERRORS:
    print("ERROR:", item)
if ERRORS:
    print(f"Accessibility/document baseline failed: {len(ERRORS)} error(s), {len(WARNINGS)} warning(s).")
    sys.exit(1)
print(f"Baseline passed with {len(WARNINGS)} advisory warning(s).")
