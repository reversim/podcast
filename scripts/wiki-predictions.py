#!/usr/bin/env python3
"""Predictions ledger: what the hosts and guests predicted in the Carburetor prediction episodes, and what happened.

Data: wiki/data/predictions/<episode id>.json   one file for each episode
  {"id", "episode", "year_recorded", "predictions": [
     {"n", "by", "text", "sec", "about_year", "topic",
      "proposed_status", "evidence", "sources": [url, ...],     <- proposed by Claude, NOT public
      "approved_status": null | "came_true" | "partly" | "no" | "too_early"}]}   <- set only by Ran, public

Rule: a status shows on the site only when Ran has approved it (approved_status). Claude proposes with evidence.

  python3 scripts/wiki-predictions.py put EPISODE_ID < file.json   check and save the predictions of one episode
  python3 scripts/wiki-predictions.py review                       write docs/predictions-review.md (for Ran to approve)
  python3 scripts/wiki-predictions.py approve EPISODE_ID N [STATUS]   Ran approves prediction N (default: the proposed status)
  python3 scripts/wiki-predictions.py stats                        count by status
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIR = ROOT / "wiki/data/predictions"
STATUSES = ["came_true", "partly", "no", "too_early", "unknown"]
PUBLIC = ["came_true", "partly", "no", "too_early"]
LABEL = {"came_true": "התגשם", "partly": "התגשם חלקית", "no": "לא התגשם", "too_early": "מוקדם לדעת", "unknown": "לא ידוע"}


def transcript_len(pid):
    f = ROOT / "transcripts" / f"{pid.lower()}.md"
    if not f.exists(): sys.exit(f"REJECTED: no transcript for {pid}")
    secs = [int(m.group(1)) * 60 + int(m.group(2)) for m in re.finditer(r"^\[(\d+):(\d\d)\]", f.read_text(encoding="utf8"), re.M)]
    return max(secs or [0]), f.read_text(encoding="utf8").lower()


def cmd_put(pid):
    o = json.loads(sys.stdin.read())
    last, text = transcript_len(pid)
    probs, out = [], []
    for i, p in enumerate(o.get("predictions", []), 1):
        t = str(p.get("text", "")).strip()
        sec = p.get("sec")
        st = p.get("proposed_status", "unknown")
        if not re.search(r"[֐-׿]", t) or len(t) < 15: probs.append(f"#{i}: text must be a Hebrew sentence")
        if not isinstance(sec, int) or not 0 <= sec <= last + 30: probs.append(f"#{i}: sec must be inside the episode (0 to {last})")
        if st not in STATUSES: probs.append(f"#{i}: proposed_status must be one of {STATUSES}")
        if st != "unknown" and (len(str(p.get("evidence", ""))) < 30 or not p.get("sources")): probs.append(f"#{i}: a status other than unknown needs evidence and at least one source URL")
        if any(not str(u).startswith("http") for u in p.get("sources", [])): probs.append(f"#{i}: sources must be URLs")
        out.append({"n": i, "by": str(p.get("by", "")).strip(), "text": t, "sec": sec, "about_year": p.get("about_year"), "topic": str(p.get("topic", "")).strip(),
                    "proposed_status": st, "evidence": str(p.get("evidence", "")).strip(), "sources": list(p.get("sources", [])), "approved_status": None})
    if not out: probs.append("no predictions (if the episode has none, do not save a file)")
    if probs:
        print("REJECTED " + pid + ": " + "; ".join(probs)); sys.exit(1)
    old = DIR / f"{pid}.json"
    if old.exists():  # keep an approval that Ran already gave when the same prediction is saved again
        prev = {p["text"]: p["approved_status"] for p in json.loads(old.read_text(encoding="utf8"))["predictions"]}
        for p in out: p["approved_status"] = prev.get(p["text"])
    DIR.mkdir(parents=True, exist_ok=True)
    rec = {"id": pid, "episode": o.get("episode"), "year_recorded": o.get("year_recorded"), "predictions": out}
    old.write_text(json.dumps(rec, ensure_ascii=False, indent=1) + "\n", encoding="utf8")
    print(f"OK {pid}: {len(out)} predictions")


def load():
    return [json.loads(f.read_text(encoding="utf8")) for f in sorted(DIR.glob("*.json"))]


def cmd_review():
    lines = ["# Predictions: review for Ran", "",
             "Claude proposes a status and the evidence. A status goes on the site only after you approve it.",
             "Approve with: `python3 scripts/wiki-predictions.py approve EPISODE_ID N [STATUS]` (STATUS: came_true, partly, no, too_early).", ""]
    for r in load():
        lines += [f"## {r['id']} (episode {r.get('episode')}, recorded {r.get('year_recorded')})", ""]
        for p in r["predictions"]:
            mark = f"approved: {p['approved_status']}" if p["approved_status"] else f"PROPOSED: {p['proposed_status']}"
            lines += [f"{p['n']}. [{p['sec'] // 60}:{p['sec'] % 60:02d}] {p['by']}: {p['text']} (about {p['about_year']}) -- **{mark}**",
                      f"   - evidence: {p['evidence'] or '-'}"] + [f"   - source: {u}" for u in p["sources"]] + [""]
    (ROOT / "docs/predictions-review.md").write_text("\n".join(lines) + "\n", encoding="utf8")
    print("wrote docs/predictions-review.md")


def cmd_approve(pid, n, status=None):
    f = DIR / f"{pid}.json"
    r = json.loads(f.read_text(encoding="utf8"))
    p = next(p for p in r["predictions"] if p["n"] == int(n))
    status = status or p["proposed_status"]
    if status not in PUBLIC: sys.exit(f"status must be one of {PUBLIC}")
    p["approved_status"] = status
    f.write_text(json.dumps(r, ensure_ascii=False, indent=1) + "\n", encoding="utf8")
    print(f"approved {pid} #{n}: {status}")


def cmd_stats():
    c = {}
    for r in load():
        for p in r["predictions"]:
            k = p["approved_status"] or f"proposed:{p['proposed_status']}"
            c[k] = c.get(k, 0) + 1
    print(c)


if __name__ == "__main__":
    a = sys.argv[1:]
    {"put": lambda: cmd_put(a[1]), "review": cmd_review, "approve": lambda: cmd_approve(*a[1:]), "stats": cmd_stats}[a[0]]()
