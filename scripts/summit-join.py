#!/usr/bin/env python3
"""Join the "Summit 20xx" audio posts of this site to the talks of summit.reversim.com.

Matching order (exact only, no guessing): 1. YouTube id in the post body; 2. same year and same normalized title.
Output: src/data/summit-posts.json (post file name -> youtube_id), the endpoint src/pages/summit-links.json.ts reads it (stable contract),
        docs/summit-join-report.md (posts without a match, for Ran).
Run: python3 scripts/summit-join.py [talks.jsonl]   (default: download https://summit.reversim.com/wiki/talks.jsonl)
"""
import json, re, sys, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://www.reversim.com"
norm = lambda s: re.sub(r"[^a-z0-9א-ת]+", " ", s.lower()).strip()


def main():
    raw = Path(sys.argv[1]).read_text(encoding="utf8") if len(sys.argv) > 1 else urllib.request.urlopen("https://summit.reversim.com/wiki/talks.jsonl").read().decode("utf8")
    talks = [json.loads(l) for l in raw.splitlines() if l.strip()]
    by_id, by_title = {}, {}
    for t in talks:
        m = re.search(r"[?&]v=([\w-]{11})", t.get("youtube") or "")
        if not m: continue
        t["vid"] = m.group(1)
        by_id[t["vid"]] = t
        by_title.setdefault((t["year"], norm(t["title"])), []).append(t)
    out, miss, how = {}, [], {"youtube": 0, "title": 0}
    for f in sorted((ROOT / "src/content/posts").glob("*summit*.md")):
        txt = f.read_text(encoding="utf8")
        head = txt.split("\n---")[0]
        if not re.search(r"^  - summit\s*$", head, re.M): continue
        title = re.search(r'^title:\s*"?(.+?)"?\s*$', head, re.M).group(1)
        year = int(re.search(r"Summit (\d{4})", title).group(1)) if re.search(r"Summit (\d{4})", title) else int(f.name[:4])
        vids = [v for v in re.findall(r"(?:youtu\.be/|[?&]v=|embed/)([\w-]{11})", txt) if v in by_id]
        hit, kind = None, None
        if vids and len({v for v in vids}) == 1: hit, kind = by_id[vids[0]], "youtube"
        else:
            name = re.sub(r"^Summit \d{4}:\s*", "", title)
            name = re.sub(r",\s*by .*$", "", name)
            c = by_title.get((year, norm(name)), [])
            if len(c) == 1: hit, kind = c[0], "title"
        if hit:
            out[f.stem] = hit["vid"]; how[kind] += 1
        else:
            miss.append((f.stem, title))
    (ROOT / "src/data/summit-posts.json").write_text(json.dumps(out, indent="\t", ensure_ascii=False) + "\n", encoding="utf8")
    print(f"matched {len(out)} {how}, unmatched {len(miss)}")
    (ROOT / "docs/summit-join-report.md").write_text("# Summit join: posts without a match\n\nExact matching only. Fix by hand or tell the summit team.\n\n" + "\n".join(f"- {k}: {t}" for k, t in miss) + "\n", encoding="utf8")

main()
