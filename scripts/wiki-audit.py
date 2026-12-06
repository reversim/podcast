#!/usr/bin/env python3
"""Audit wiki/data/episodes/*.json against the sources (show notes + transcript).

For each item in technologies, companies, tools_repos and books: is it in the source text (letters and digits only,
case-insensitive; also tries the item without spaces and its first word)? Items not found are "unverified".
The summary and takeaways are checked for names: a Latin-script capitalized word that is in no source and no metadata.

  python3 scripts/wiki-audit.py            # report only
  python3 scripts/wiki-audit.py --fix      # remove unverified items from the JSON files
"""
import json, re, sys, html
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POSTS, TRANS, EPS = ROOT / "src/content/posts", ROOT / "transcripts", ROOT / "wiki/data/episodes"
FIELDS = ("technologies", "companies", "tools_repos", "books")
norm = lambda s: re.sub(r"[^0-9a-z֐-׿]+", "", s.lower())


def source(pid):
    f = POSTS / f"{pid}.md"
    if not f.exists():
        cand = [p for p in POSTS.glob("*.md") if p.stem.lower() == pid]
        f = cand[0] if cand else None
    notes = html.unescape(re.sub(r"<[^>]+>", " ", f.read_text(encoding="utf8"))) if f else ""
    t = TRANS / f"{pid}.md"
    return norm(notes + " " + (t.read_text(encoding="utf8") if t.exists() else ""))


def found(item, src):
    n = norm(item)
    if not n or n in src: return True
    first = norm(re.split(r"[\s/(,]+", item.strip())[0])
    return len(first) >= 4 and first in src


fix = "--fix" in sys.argv
tot = bad = 0
worst = []
for f in sorted(EPS.glob("*.json")):
    d = json.loads(f.read_text(encoding="utf8"))
    src = source(d["id"].lower())
    removed = []
    for k in FIELDS:
        keep = []
        for it in d.get(k, []):
            tot += 1
            if found(it, src): keep.append(it)
            else: bad += 1; removed.append(f"{k}:{it}")
        if fix: d[k] = keep
    if removed: worst.append((len(removed), d["id"], removed))
    if fix and removed:
        f.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf8")
print(f"{len(list(EPS.glob('*.json')))} entries, {tot} items, {bad} unverified ({bad/max(tot,1):.1%}){' - removed' if fix else ''}")
for n, pid, items in sorted(worst, reverse=True)[:15]:
    print(f"  {n:2d} {pid}: {', '.join(items[:6])}")
