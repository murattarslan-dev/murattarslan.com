#!/usr/bin/env python3
"""kam.murattarslan.com: icerik/*.md + sablon.html + statik/ -> dist/

Kullanım: pip install markdown jinja2 pyyaml && python3 kam/build.py
dist/ commit'lenir; main'e girince Cloudflare (kam-web) yayınlar.
"""
import re
import shutil
from pathlib import Path

import jinja2
import markdown
import yaml

ROOT = Path(__file__).parent
DIST = ROOT / "dist"


def main():
    template = jinja2.Template((ROOT / "sablon.html").read_text(encoding="utf-8"))
    shutil.rmtree(DIST, ignore_errors=True)
    shutil.copytree(ROOT / "statik", DIST / "statik")
    for f in sorted((ROOT / "icerik").glob("*.md")):
        _, front, body = re.split(r"^---\s*$", f.read_text(encoding="utf-8"), maxsplit=2, flags=re.M)
        meta = yaml.safe_load(front)
        html = markdown.markdown(body, extensions=["toc", "md_in_html"], output_format="html5")
        out = DIST / meta["yol"]
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(template.render(body=html, **meta), encoding="utf-8")


if __name__ == "__main__":
    main()
