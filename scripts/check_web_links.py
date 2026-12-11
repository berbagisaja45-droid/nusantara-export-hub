#!/usr/bin/env python3
"""Validate local href/src references in the static web site."""
from html.parser import HTMLParser
from xml.etree import ElementTree
from pathlib import Path
from urllib.parse import unquote, urlsplit
import sys

ROOT = Path("web").resolve()
ERRORS = []

class Scanner(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.ids = set()
        self.refs = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        ident = attrs.get("id") or attrs.get("name")
        if ident:
            self.ids.add(ident)
        for attr in ("href", "src"):
            value = attrs.get(attr)
            if value:
                self.refs.append((attr, value.strip()))

pages = {}
for file in ROOT.rglob("*.html"):
    scanner = Scanner(file)
    try:
        scanner.feed(file.read_text(encoding="utf-8"))
    except Exception as exc:
        ERRORS.append(f"{file.relative_to(ROOT)}: cannot parse HTML: {exc}")
        continue
    pages[file.resolve()] = scanner

for file, scanner in pages.items():
    for attr, raw in scanner.refs:
        if not raw or raw.startswith(("#", "data:", "javascript:", "mailto:", "tel:")):
            if raw.startswith("#") and len(raw) > 1 and unquote(raw[1:]) not in scanner.ids:
                ERRORS.append(f"{file.relative_to(ROOT)}: missing anchor {raw}")
            continue
        parts = urlsplit(raw)
        if parts.scheme or parts.netloc:
            continue
        target_text = unquote(parts.path)
        if target_text.startswith("/"):
            target = (ROOT / target_text.lstrip("/")).resolve()
        else:
            target = (file.parent / target_text).resolve()
        if target.is_dir():
            target = target / "index.html"
        if not target.exists():
            ERRORS.append(f"{file.relative_to(ROOT)}: broken {attr} -> {raw}")
            continue
        if parts.fragment and target.suffix.lower() == ".html" and target.resolve() in pages:
            target_scanner = pages[target.resolve()]
            if unquote(parts.fragment) not in target_scanner.ids:
                ERRORS.append(f"{file.relative_to(ROOT)}: missing anchor -> {raw}")

if ERRORS:
    print("\n".join(ERRORS))
    print(f"\nFound {len(ERRORS)} broken local reference(s).")
    sys.exit(1)
print(f"Validated {len(pages)} HTML pages: all local href/src paths and anchors resolve.")
