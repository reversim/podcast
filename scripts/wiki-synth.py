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
  python3 scripts/wiki-synth.py stale                      list the pages whose episode list changed since they were written
  uv run --with google-genai python3 scripts/wiki-synth.py update
                                                           update those pages with Gemini Flash (runs in `make wiki-new`)

The check rejects an English or technical name in the text that is not in the data of the episodes of that page,
so the writer cannot add names from memory. Hebrew text for people, English for technology names.
"""
import json, os, re, sys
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


def check(kind, key, o, written_by="claude"):
    """Return (record, problems) for a page proposed by a writer."""
    ids, recs = members(kind, key)
    if not ids: return None, [f"no episodes for {kind}/{key}"]
    probs = []
    heb = lambda s: bool(re.search(r"[\u0590-\u05FF]", s))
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
    rec = {"kind": kind, "key": key, "episodes": len(ids), "ids": ids, "overview": ov, "timeline": tl, "start_here": sh, "views": views, "written_by": written_by}
    return rec, probs


def save(rec):
    (SYN / rec["kind"]).mkdir(parents=True, exist_ok=True)
    (SYN / rec["kind"] / f"{rec['key']}.json").write_text(json.dumps(rec, ensure_ascii=False, indent=1) + "\n", encoding="utf8")


def cmd_put(kind, key):
    rec, probs = check(kind, key, json.loads(sys.stdin.read()))
    if probs:
        print(f"REJECTED {kind}/{key}: " + "; ".join(probs)); sys.exit(1)
    save(rec)
    print(f"OK {kind}/{key}: {len(rec['overview'])} paragraphs, {len(rec['timeline'])} timeline items, {len(rec['start_here'])} start-here, {len(rec['views'])} views")


def stale():
    """Pages whose episode list changed since they were written: (kind, key, new ids, old page or None)."""
    out = []
    for kind in ("topic", "series", "year"):
        for k in all_keys(kind):
            ids, _ = members(kind, k)
            if not ids: continue
            f = SYN / kind / f"{k}.json"
            old = json.loads(f.read_text(encoding="utf8")) if f.exists() else None
            if old is None: new = ids
            elif "ids" in old: new = [i for i in ids if i not in old["ids"]]
            else: new = ids[old["episodes"]:] if len(ids) > old["episodes"] else []
            if new: out.append((kind, k, new, old))
    return out


def brief_text(ids, recs):
    out = []
    for pid in ids:
        r, c = recs[pid], CAT.get(pid, {})
        title, date = head(pid)
        guests = ", ".join(g.get("name_he") or g.get("name_en", "") for g in c.get("guests", []))
        out += [f"## {pid} | {date} | {title} | kind={c.get('kind')} | guests: {guests or '-'}", r["summary"],
                *[f"- {t}" for t in r["takeaways"][:2]],
                "tech: " + ", ".join(r["technologies"][:8]) + (" | companies: " + ", ".join(r["companies"][:5]) if r["companies"] else ""), ""]
    return "\n".join(out)


RULES = """Rules:
- Write in Hebrew. Write technology and company names in English, as they appear in the data.
- Use only facts and names from the episode data below. Do not add a name of a person, company or technology from memory.
- Refer to an episode by its number ("פרק 525").
- Return JSON only: {"overview": [3 to 6 paragraphs], "timeline": [3 to 8 {"period", "text"}], "start_here": [3 to 7 {"id", "why"}], "views": [...]}.
- start_here ids must be episode ids of this page. views: 2 to 5 different opinions between episodes for a topic page, else an empty list."""


def write_page(kind, key, new, old, model):
    from google import genai
    ids, recs = members(kind, key)
    label = {"topic": f"the topic '{key}'", "year": f"the year {key}", "series": f"the series '{SERIES.get(key, key)}'"}[kind]
    if old:
        cur = {k: old[k] for k in ("overview", "timeline", "start_here", "views")}
        ask = (f"This is the wiki overview page of {label} of the Hebrew tech podcast Reversim. New episodes were added to this page. "
               "Update the page so it includes the new episodes. Keep all the other text as it is. Change the smallest part possible: "
               "add the new episodes to the paragraph and the timeline item where they fit (or add one timeline item for a new period), "
               "and correct counts and episode ranges in the text. Change start_here or views only if a new episode is a clear fit.\n"
               + RULES + "\n\nCURRENT PAGE:\n" + json.dumps(cur, ensure_ascii=False, indent=1) + "\n\nNEW EPISODES:\n" + brief_text(new, recs))
    else:
        ask = (f"Write the wiki overview page of {label} of the Hebrew tech podcast Reversim, from the episode entries below. "
               f"It has {len(ids)} episodes. The overview tells what the page covers and how it changed over time.\n" + RULES
               + "\n\nEPISODES:\n" + brief_text(ids, recs))
    cl = genai.Client()
    msg = ask
    for attempt in range(3):
        r = cl.models.generate_content(model=model, contents=msg, config={"temperature": 0.2, "response_mime_type": "application/json"})
        try: o = json.loads(r.text)
        except Exception: o, probs = {}, ["the answer is not JSON"]
        else: rec, probs = check(kind, key, o, written_by=("claude, updated by " if old and old.get("written_by", "claude").startswith("claude") else "") + model)
        if not probs:
            save(rec); return True, attempt + 1
        msg = ask + "\n\nYour last answer was rejected: " + "; ".join(probs) + ". Correct it."
    return False, "; ".join(probs)


def cmd_update(model):
    """Bring every page whose episode list changed up to date (Gemini Flash). Runs in `make wiki-new`."""
    todo = stale()
    if not todo: print("synthesis pages: all up to date"); return
    bad = 0
    for kind, key, new, old in todo:
        ok, info = write_page(kind, key, new, old, model)
        if ok: print(f"OK {kind}/{key}: +{len(new)} episodes ({'new page' if not old else 'updated'}, {info} tries)")
        else: bad += 1; print(f"FAILED {kind}/{key}: {info}")
    if bad: sys.exit(f"{bad} synthesis pages failed. Run 'make wiki-synth-update' again, or write them with brief/put.")


def cmd_todo():
    for kind in ("topic", "series", "year"):
        for k in all_keys(kind):
            if not (SYN / kind / f"{k}.json").exists(): print(kind, k, len(members(kind, k)[0]))


if __name__ == "__main__":
    a = sys.argv[1:]
    {"update": lambda: cmd_update(os.environ.get("WIKI_MODEL", "gemini-3.8-flash")), "stale": lambda: [print(k, key, len(n), "new page" if o is None else "") for k, key, n, o in stale()],
     "keys": lambda: cmd_keys(a[1]), "brief": lambda: cmd_brief(a[1], a[2]), "put": lambda: cmd_put(a[1], a[2]), "series": cmd_series, "todo": cmd_todo}[a[0]]()
