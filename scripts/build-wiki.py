#!/usr/bin/env python3
"""LLM wiki over the podcast archive (the "LLM wiki" pattern: raw sources stay unchanged, the LLM owns the wiki data).

Raw sources: src/content/posts/ (show notes) and transcripts/ (machine transcripts). This script never changes them.
Wiki data:   wiki/data/episodes/<post id>.json   (one per episode; committed; Astro renders the pages from it)
             wiki/data/log.jsonl                 (what was run, when, what it cost)

Stage `ingest` (Gemini Batch API, half price, model gemini-3.8-flash; never a Pro model):
  set -a && . ./.env && set +a
  uv run --with google-genai python3 scripts/build-wiki.py submit [--limit N] [--ids ID ...] [--force]
  uv run --with google-genai python3 scripts/build-wiki.py collect [--wait]
A new episode needs only: `submit --ids <id>` then `collect --wait` (one call). Make produce can run this.

Rules for the LLM (checked in the prompt and in `collect`):
- Names of people come only from the metadata (hosts and guests). The summary does not name anyone else.
- Key points have a time in seconds that must exist in the transcript. `collect` snaps it to the nearest transcript line.
- Hebrew text for people. English for technology names.
"""
import argparse, datetime, json, os, re, sys, time, html
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POSTS, TRANS, DATA = ROOT / "src/content/posts", ROOT / "transcripts", ROOT / "wiki/data"
MODEL = os.environ.get("WIKI_MODEL", "gemini-3.8-flash")
PRICE_IN, PRICE_OUT, BATCH = 0.75, 3.75, 0.5  # USD per 1M tokens, standard. 3.8-flash intro price until 2026-12-31 (x2 after).
MAX_TRANSCRIPT_CHARS = 140_000
TOPICS = json.loads((ROOT / "src/data/catalog.json").read_text(encoding="utf8"))
HOSTS = "רן תבורי (Ran Tavory), אורי להב (Ori Lahav)"


def post_files():
    out = []
    for f in sorted(POSTS.glob("*.md")):
        head = f.read_text(encoding="utf8").split("\n---")[0]
        g = lambda k: (re.search(rf"^{k}:\s*[\"']?(.+?)[\"']?\s*$", head, re.M) or [None, ""])[1]
        if not g("audio_url") or g("draft") == "true" or re.match(r"Summit 20", g("title")):
            continue
        out.append(f.stem)
    return out


def show_notes(pid):
    raw = (POSTS / f"{pid}.md").read_text(encoding="utf8")
    i = raw.index("\n---", 3)
    head, body = raw[:i], raw[i + 4:]
    g = lambda k: (re.search(rf"^{k}:\s*[\"']?(.+?)[\"']?\s*$", head, re.M) or [None, ""])[1]
    body = re.sub(r"<(style|script)[\s\S]*?</\1>", " ", body, flags=re.I)
    body = re.sub(r'<a [^>]*href="([^"]*)"[^>]*>(.*?)</a>', lambda m: f"{re.sub('<[^>]+>', '', m.group(2))} <{m.group(1)}>", body, flags=re.S)
    body = re.sub(r"<(br|/p|/div|/li)[^>]*>", "\n", body)
    body = html.unescape(re.sub(r"<[^>]+>", "", body))
    body = re.sub(r"[ \t]+", " ", re.sub(r"\n\s*\n+", "\n", body)).strip()
    return {"title": g("title"), "date": g("date")[:10], "episode": g("episode"), "notes": body[:12000]}


def prompt(pid):
    m = show_notes(pid)
    cat = TOPICS.get(pid, {})
    guests = "; ".join(" ".join(filter(None, [x.get("name_he"), f"({x['name_en']})" if x.get("name_en") else "", x.get("company"), x.get("role")])) for x in cat.get("guests", []))
    tfile = TRANS / f"{pid.lower()}.md"
    transcript = tfile.read_text(encoding="utf8")[:MAX_TRANSCRIPT_CHARS] if tfile.exists() else ""
    src = f"SHOW NOTES:\n{m['notes']}\n\n" + (f"MACHINE TRANSCRIPT (each line starts with [mm:ss] or [h:mm:ss]; it can have errors):\n{transcript}" if transcript else "There is no transcript for this episode. Use only the show notes.")
    return f"""You write the wiki entry for one episode of "רברס עם פלטפורמה" (Reversim), a Hebrew podcast for software engineers.
Episode: {m['title']} (date {m['date']}, number {m['episode'] or 'n/a'}).
Hosts (not guests): {HOSTS}. Other regular co-hosts of series: דותן נחום, אלון נתיב, נתי שלום.
Guests from the metadata: {guests or 'none listed'}.

{src}

Return one JSON object with these fields:
- "summary": 3 to 5 sentences in Hebrew. What the episode is about and what is said.
- "key_points": {"a list of 6 to 14 objects {sec, point}" if transcript else "[] (empty: there is no transcript)"}. "sec" is the time in seconds where the point starts, taken from the transcript line. "point" is one Hebrew sentence.
- "takeaways": 3 to 5 short Hebrew sentences: what a listener learns.
- "technologies": technologies, languages, frameworks, databases and protocols discussed, English names, canonical spelling (for example "Kubernetes", "PostgreSQL").
- "companies": companies and products discussed, English names.
- "tools_repos": tools, libraries and open-source projects recommended or presented, English names.
- "books": books, papers and talks mentioned (title only).
- "tags": 3 to 8 lower-case English tags for the subject.
RULES:
- Never write the name of a person who is not in the metadata above. Say "האורח", "המנחים", or "אחד המנחים". You may use the names of hosts and guests from the metadata.
- Do not invent facts. Use only the text above. If the text is unclear, leave the point out.
- Write English product and company names in English letters."""


def usage_cost(ti, to):
    return (ti * PRICE_IN + to * PRICE_OUT) / 1e6 * BATCH


def log(kind, **kw):
    DATA.mkdir(parents=True, exist_ok=True)
    with (DATA / "log.jsonl").open("a", encoding="utf8") as f:
        f.write(json.dumps({"at": datetime.datetime.now().isoformat(timespec="seconds"), "kind": kind, **kw}, ensure_ascii=False) + "\n")


def client():
    from google import genai
    return genai.Client()


def submit(a):
    from google.genai import types
    ids = a.ids or post_files()
    ids = [i for i in ids if a.force or not (DATA / "episodes" / f"{i.lower()}.json").exists()]
    if a.limit: ids = ids[-a.limit:]  # the newest are last in file order
    if not ids: print("nothing to do"); return
    reqs = [{"key": i, "request": {"contents": [{"role": "user", "parts": [{"text": prompt(i)}]}],
                                    "generation_config": {"temperature": 0.2, "max_output_tokens": 8192, "response_mime_type": "application/json"}}} for i in ids]
    work = DATA / "work"; work.mkdir(parents=True, exist_ok=True)
    jsonl = work / "requests.jsonl"
    jsonl.write_text("\n".join(json.dumps(r, ensure_ascii=False) for r in reqs) + "\n", encoding="utf8")
    cl = client()
    if len(ids) <= 20:  # a new episode: inline requests, no file upload (some networks block the upload service)
        src = [{"contents": r["request"]["contents"], "config": r["request"]["generation_config"]} for r in reqs]
    else:
        src = cl.files.upload(file=str(jsonl), config=types.UploadFileConfig(mime_type="jsonl", display_name="reversim-wiki")).name
    job = cl.batches.create(model=MODEL, src=src, config={"display_name": f"reversim-wiki-{int(time.time())}"})
    (work / "job.json").write_text(json.dumps({"job": job.name, "ids": ids, "model": MODEL}))
    log("submit", job=job.name, episodes=len(ids), model=MODEL)
    print(f"{len(ids)} episodes, job {job.name}")


def snap(points, lines):
    """Keep only key points whose time is in the transcript range; move each to the nearest transcript line."""
    if not lines: return []
    out = []
    for p in points or []:
        try: s = int(p["sec"])
        except Exception: continue
        near = min(lines, key=lambda t: abs(t - s))
        if abs(near - s) <= 90 and isinstance(p.get("point"), str) and p["point"].strip():
            out.append({"sec": near, "point": p["point"].strip()})
    return sorted(out, key=lambda x: x["sec"])


def line_times(pid):
    f = TRANS / f"{pid.lower()}.md"
    if not f.exists(): return []
    ts = []
    for m in re.finditer(r"^\[(?:(\d+):)?(\d+):(\d\d)\]", f.read_text(encoding="utf8"), re.M):
        ts.append(int(m.group(1) or 0) * 3600 + int(m.group(2)) * 60 + int(m.group(3)))
    return ts


def make_record(pid, obj, model):
    times = line_times(pid)
    return {"id": pid, "model": model, "has_transcript": bool(times),
            "summary": str(obj.get("summary", "")).strip(),
            "key_points": snap(obj.get("key_points"), times),
            "takeaways": [str(x).strip() for x in obj.get("takeaways", []) if str(x).strip()],
            **{k: sorted({str(x).strip() for x in obj.get(k, []) if str(x).strip()}) for k in ("technologies", "companies", "tools_repos", "books", "tags")}}


def brief(a):
    """Print the source text and the rules for one episode (for an agent that writes the entry itself)."""
    for pid in a.ids:
        print(f"===== EPISODE {pid} =====\n{prompt(pid)}\n")


def put(a):
    """Read one JSON object from stdin, check it, and write wiki/data/episodes/<id>.json."""
    obj = json.loads(sys.stdin.read())
    rec = make_record(a.id, obj, a.model)
    probs = []
    if not re.search(r"[\u0590-\u05ff]", rec["summary"]) or len(rec["summary"]) < 80: probs.append("summary must be Hebrew, 3 to 5 sentences")
    if len(rec["takeaways"]) < 2: probs.append("need 2 or more takeaways")
    if rec["has_transcript"] and len(rec["key_points"]) < 4: probs.append(f"need 6+ key points with times from the transcript (kept {len(rec['key_points'])} after the time check)")
    if not rec["has_transcript"] and rec["key_points"]: probs.append("no transcript: key_points must be empty")
    if rec["has_transcript"] and not rec["technologies"] and not rec["companies"]: probs.append("technologies and companies are both empty")
    if probs:
        print("REJECTED " + a.id + ": " + "; ".join(probs)); sys.exit(1)
    (DATA / "episodes").mkdir(parents=True, exist_ok=True)
    (DATA / "episodes" / f"{a.id.lower()}.json").write_text(json.dumps(rec, ensure_ascii=False, indent=1) + "\n", encoding="utf8")
    log("put", id=a.id, model=a.model)
    print(f"OK {a.id}: {len(rec['key_points'])} key points, {len(rec['technologies'])} technologies")


def todo(a):
    ids = [i for i in post_files() if not (DATA / "episodes" / f"{i.lower()}.json").exists()]
    if a.transcripts is not None:
        ids = [i for i in ids if (TRANS / f"{i.lower()}.md").exists() == a.transcripts]
    print("\n".join(ids))


def collect(a):
    cl = client()
    st = json.loads((DATA / "work/job.json").read_text())
    if st.get("collected"): print(f"job {st['job']} is already collected"); return
    while True:
        job = cl.batches.get(name=st["job"])
        print(job.state.name, flush=True)
        if job.state.name in ("JOB_STATE_SUCCEEDED", "JOB_STATE_FAILED", "JOB_STATE_CANCELLED", "JOB_STATE_EXPIRED"): break
        if not a.wait: return
        time.sleep(60)
    if job.state.name != "JOB_STATE_SUCCEEDED": sys.exit(f"batch ended: {job.state.name}")
    if job.dest.inlined_responses:  # inline job: responses come in the order of st["ids"]
        data = "\n".join(json.dumps({"key": pid, "response": r.response.model_dump(mode="json", by_alias=True) if r.response else {}})
                         for pid, r in zip(st["ids"], job.dest.inlined_responses))
    else:
        data = cl.files.download(file=job.dest.file_name).decode()
    (DATA / "episodes").mkdir(parents=True, exist_ok=True)
    ti = to = ok = bad = 0
    for line in data.splitlines():
        r = json.loads(line); pid = r["key"]; resp = r.get("response") or {}
        try:
            text = "".join(x.get("text", "") for x in resp["candidates"][0]["content"]["parts"])
            obj = json.loads(text)
        except Exception as e:
            print(f"✗ {pid}: {e}"); bad += 1; continue
        u = resp.get("usageMetadata", {}); ti += u.get("promptTokenCount") or 0; to += (u.get("candidatesTokenCount") or 0) + (u.get("thoughtsTokenCount") or 0)
        rec = make_record(pid, obj, st["model"])
        if len(rec["summary"]) < 40: print(f"✗ {pid}: no summary"); bad += 1; continue
        (DATA / "episodes" / f"{pid.lower()}.json").write_text(json.dumps(rec, ensure_ascii=False, indent=1) + "\n", encoding="utf8")
        ok += 1
    cost = usage_cost(ti, to)
    (DATA / "work/job.json").write_text(json.dumps({**st, "collected": True}))
    log("collect", job=st["job"], ok=ok, bad=bad, tokens_in=ti, tokens_out=to, cost_usd=round(cost, 3))
    print(f"{ok} written, {bad} failed; tokens in {ti:,} out {to:,}; cost ${cost:.2f} (Batch)")


p = argparse.ArgumentParser()
s = p.add_subparsers(dest="cmd", required=True)
x = s.add_parser("submit"); x.add_argument("--limit", type=int); x.add_argument("--ids", nargs="*"); x.add_argument("--force", action="store_true"); x.set_defaults(f=submit)
y = s.add_parser("collect"); y.add_argument("--wait", action="store_true"); y.set_defaults(f=collect)
b = s.add_parser("brief"); b.add_argument("ids", nargs="+"); b.set_defaults(f=brief)
c = s.add_parser("put"); c.add_argument("id"); c.add_argument("--model", default="claude-haiku-5-5"); c.set_defaults(f=put)
d = s.add_parser("todo"); d.add_argument("--transcripts", type=lambda v: v == "yes", default=None, help="yes: only episodes with a transcript; no: only without"); d.set_defaults(f=todo)
a = p.parse_args(); a.f(a)
