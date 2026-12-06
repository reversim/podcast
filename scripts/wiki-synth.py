#!/usr/bin/env python3
"""Synthesis pages of the wiki: one overview for each topic, year and series, written by Claude from the episode entries.

Input:  wiki/data/episodes/*.json (per-episode entries) and src/data/catalog.json (topics, kinds, guests).
Output: wiki/data/synth/<kind>/<key>.json   kind = topic | year | series
        wiki/data/series.json               which episodes belong to each series (the Astro pages read it)

  python3 scripts/wiki-synth.py keys topic|year|series     list the keys with their episode counts
  python3 scripts/wiki-synth.py brief KIND KEY             print the episodes of one page (for the writer)
  python3 scripts/wiki-synth.py put KIND KEY < page.json   check and save one page
  python3 scripts/wiki-synth.py series                     write wiki/data/series.json
  python3 scripts/wiki-synth.py todo                       list the pages that are not written yet

The check rejects an English or technical name in the text that is not in the data of the episodes of that page,
so the writer cannot add names from memory. Hebrew text for people, English for technology names.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EPS, SYN = ROOT / "wiki/data/episodes", ROOT / "wiki/data/synth"
CAT = json.loads((ROOT / "src/data/catalog.json").read_text(encoding="utf8"))
TOPIC_LABELS = ["ai", "data", "architecture", "infra", "databases", "frontend", "security", "languages", "quality", "management", "career", "product", "opensource", "lowlevel"]
SERIES = {
    "bumpers": "Bumpers",
    "carburetor": "Carburetor",
    "final-class": "Final Class",
    "fogcast": "Fogcast",
    "april-1": "אחד באפריל",
}
APRIL_1 = ["2017-04-319-bumpers-38", "2018-03-337-bumpers-47", "2019-04-364-bumpers-57", "2020-04-387-bumpers-66", "2021-04-405-bumpers-68.html"]


def records():
    out = {}
    for f in EPS.glob("*.json"):
        d = json.loads(f.read_text(encoding="utf8"))
        out[d["id"]] = d
    return out


def head(pid):
    raw = (ROOT / "src/content/posts" / f"{pid}.md").read_text(encoding="utf8")
    h = raw.split("\n---")[0]
    g = lambda k: (re.search(rf"^{k}:\s*[\"']?(.+?)[\"']?\s*$", h, re.M) or [None, ""])[1]
    return g("title"), g("date")[:10]


def members(kind, key):
    recs = records()
    ids = []
    for pid in recs:
        c = CAT.get(pid, {})
        if kind == "topic" and key in c.get("topics", []): ids.append(pid)
        elif kind == "year" and pid[:4] == key: ids.append(pid)
        elif kind == "series":
            if key in ("bumpers", "carburetor") and c.get("kind") == key: ids.append(pid)
            elif key == "final-class" and "final-class" in pid: ids.append(pid)
            elif key == "fogcast" and "fogcast" in pid: ids.append(pid)
            elif key == "april-1" and pid in APRIL_1: ids.append(pid)
    return sorted(ids, key=lambda p: head(p)[1]), recs


def all_keys(kind):
    if kind == "topic": return TOPIC_LABELS
    if kind == "series": return list(SERIES)
    return sorted({p[:4] for p in records()})


def cmd_keys(kind):
    for k in all_keys(kind):
        print(k, len(members(kind, k)[0]))


def cmd_series():
    out = {k: {"title": t, "ids": members("series", k)[0]} for k, t in SERIES.items()}
    (ROOT / "wiki/data/series.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf8")
    print({k: len(v["ids"]) for k, v in out.items()})


def cmd_brief(kind, key):
    ids, recs = members(kind, key)
    print(f"PAGE {kind}/{key}: {len(ids)} episodes. Write the page from these entries only.\n")
    for pid in ids:
        r, c = recs[pid], CAT.get(pid, {})
        title, date = head(pid)
        guests = ", ".join(g.get("name_he") or g.get("name_en", "") for g in c.get("guests", []))
        print(f"## {pid} | {date} | {title} | kind={c.get('kind')} | guests: {guests or '-'}")
        print(r["summary"])
        for t in r["takeaways"][:2]: print(f"- {t}")
        print("tech: " + ", ".join(r["technologies"][:8]) + (" | companies: " + ", ".join(r["companies"][:5]) if r["companies"] else ""))
        print()


def corpus(ids, recs):
    parts = []
    for pid in ids:
        r, c = recs[pid], CAT.get(pid, {})
        parts += [pid, head(pid)[0], r["summary"], *r["takeaways"], *r["technologies"], *r["companies"], *r["tools_repos"], *r["books"], *r["tags"]]
        parts += [g.get("name_en", "") + " " + g.get("company", "") for g in c.get("guests", [])]
    return " ".join(parts).lower() + " reversim bumpers carburetor fogcast final class"


def cmd_put(kind, key):
    ids, recs = members(kind, key)
    if not ids: sys.exit(f"REJECTED: no episodes for {kind}/{key}")
    o = json.loads(sys.stdin.read())
    probs = []
    heb = lambda s: bool(re.search(r"[֐-׿]", s))
    ov = [str(x).strip() for x in o.get("overview", []) if str(x).strip()]
    if not 3 <= len(ov) <= 6 or any(len(p) < 60 or not heb(p) for p in ov): probs.append("overview: 3 to 6 Hebrew paragraphs, each 60+ characters")
    tl = [{"period": str(x.get("period", "")).strip(), "text": str(x.get("text", "")).strip()} for x in o.get("timeline", [])]
    if not 3 <= len(tl) <= 8 or any(not t["period"] or not heb(t["text"]) for t in tl): probs.append("timeline: 3 to 8 items with period and Hebrew text")
    sh = [{"id": str(x.get("id", "")), "why": str(x.get("why", "")).strip()} for x in o.get("start_here", [])]
    if not 3 <= len(sh) <= 7 or any(x["id"] not in ids or not heb(x["why"]) for x in sh): probs.append("start_here: 3 to 7 items, id from this page's episodes, Hebrew why")
    views = [str(x).strip() for x in o.get("views", []) if str(x).strip()]
    if kind == "topic" and not 2 <= len(views) <= 5: probs.append("views: 2 to 5 different views (topics only)")
    text = " ".join(ov + [t["text"] for t in tl] + [x["why"] for x in sh] + views)
    known = corpus(ids, recs)
    unseen = sorted({w for w in re.findall(r"\b[A-Z][A-Za-z0-9.+#]{2,}\b", text) if w.lower() not in known})
    if unseen: probs.append("names not in the data of these episodes: " + ", ".join(unseen))
    if probs:
        print(f"REJECTED {kind}/{key}: " + "; ".join(probs)); sys.exit(1)
    rec = {"kind": kind, "key": key, "episodes": len(ids), "overview": ov, "timeline": tl, "start_here": sh, "views": views, "written_by": "claude"}
    (SYN / kind).mkdir(parents=True, exist_ok=True)
    (SYN / kind / f"{key}.json").write_text(json.dumps(rec, ensure_ascii=False, indent=1) + "\n", encoding="utf8")
    print(f"OK {kind}/{key}: {len(ov)} paragraphs, {len(tl)} timeline items, {len(sh)} start-here, {len(views)} views")


def cmd_todo():
    for kind in ("topic", "series", "year"):
        for k in all_keys(kind):
            if not (SYN / kind / f"{k}.json").exists(): print(kind, k, len(members(kind, k)[0]))


if __name__ == "__main__":
    a = sys.argv[1:]
    {"keys": lambda: cmd_keys(a[1]), "brief": lambda: cmd_brief(a[1], a[2]), "put": lambda: cmd_put(a[1], a[2]), "series": cmd_series, "todo": cmd_todo}[a[0]]()
