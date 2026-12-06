#!/usr/bin/env python3
"""Transcribe podcast episodes with Gemini Flash-Lite on the Batch API (half price). Never use a Pro model.

Output format is the same as the existing transcripts: `[MM:SS] **Speaker**: text`, one timestamp per paragraph.

  set -a && . ./.env && set +a
  uv run --with google-genai python3 scripts/transcribe-batch.py submit --out DIR ID [ID ...]
  uv run --with google-genai python3 scripts/transcribe-batch.py collect --out DIR      # polls, then writes DIR/<id>.md

ID is a post file name without .md (for example 2009-04-18-erlang). State is kept in DIR/batch.json.
`collect` checks the timestamps against the audio length and writes a report line for each episode.
Cost is printed from the real token counts (price below x 0.5 for Batch).
"""
import argparse, json, re, subprocess, sys, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POSTS = ROOT / "src/content/posts"
import os
MODEL = os.environ.get("TRANSCRIBE_MODEL", "gemini-3.5-flash-lite")
PRICE_IN, PRICE_OUT = (0.75, 3.75) if "3.8-flash" in MODEL else (0.30, 2.50)  # USD per 1M tokens, standard tier. Batch is half. 3.8-flash: intro price until 2026-12-31 (x2 after). Check the price page before a big run.
BATCH = 0.5
MAX_DRIFT = 90  # seconds between the last timestamp and the audio end


def front(post):
    head = (POSTS / f"{post}.md").read_text(encoding="utf8").split("\n---")[0]
    g = lambda k: (re.search(rf"^{k}:\s*[\"']?(.+?)[\"']?\s*$", head, re.M) or [None, ""])[1]
    return {"audio": g("audio_url"), "title": g("title"), "episode": g("episode")}


def guests(post):
    cat = json.loads((ROOT / "src/data/catalog.json").read_text(encoding="utf8"))
    e = cat.get(post) or {}
    out = []
    for x in e.get("guests", []) if e else []:
        out.append(" ".join(filter(None, [x.get("name_he"), f"({x['name_en']})" if x.get("name_en") else "", x.get("company")])))
    return out


def prompt(meta, names, part=None):
    hint = f"Guests (names from the episode metadata; the host usually says the guest's name at the start; use it when the speech agrees): {'; '.join(names)}.\n" if names else ""
    scope = f"This audio is part {part[0]} of {part[1]} of the episode (about 10 minutes). Timestamps start at 00:00 in this file. The part can start or end in the middle of a sentence.\n" if part else ""
    return f"""{scope}This is an episode of "רברס עם פלטפורמה" (Reversim), a Hebrew podcast about software, episode {meta['episode'] or '?'}: "{meta['title']}".
The regular hosts are רן תבורי (Ran Tavory, spelled תבורי) and אורי להב (Ori Lahav). Other regular voices: דותן נחום, אלון נתיב, נתי שלום.
{hint}
Write a complete verbatim transcript in Hebrew.
Rules:
- One timestamp for each paragraph, at the start of a paragraph, in [MM:SS] format ([H:MM:SS] after one hour). Start a new paragraph at each speaker change or topic change, at least every 60 seconds.
- Format each paragraph as: [MM:SS] **Speaker name**: text
- Use the real elapsed time of this audio file, from 00:00. Reach the end of the file.
- Never repeat a paragraph. If speech repeats in the audio, write it once. If a part is unclear, mark it [?] and go on.
- Write English words, technical terms, product names and company names in English letters (Latin script) with the correct spelling. Never write them in Hebrew letters. Example: write OpenSearch, Kubernetes, Linux Foundation, never אופן סרץ or קוברנטיס.
- Name speakers by their real names. The hosts say each other's names and the guest's name at the start. Use "דובר 1" only when no name is ever said.
- Do not summarize. Do not invent words. Mark an unclear word or part with [?].
- If you do not know a speaker's name, use "דובר 1", "דובר 2".
- If the audio is silent, music only, or not speech, write only [00:00] **הערה**: no speech."""


def client():
    from google import genai
    return genai.Client()


def dur_of(path):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)]).decode())


def split(mp3, out, post, minutes):
    """Cut the episode into parts of about `minutes` minutes (no re-encoding). Returns [(path, offset_seconds)]."""
    pat = out / f"{post}__%03d.mp3"
    if not list(out.glob(f"{post}__000.mp3")):
        subprocess.check_call(["ffmpeg", "-v", "error", "-i", str(mp3), "-f", "segment", "-segment_time", str(minutes * 60), "-c", "copy", "-reset_timestamps", "1", str(pat)])
    parts, off = [], 0.0
    for f in sorted(out.glob(f"{post}__*.mp3")):
        parts.append((f, off)); off += dur_of(f)
    return parts


def prepare(cl, types, out, post, minutes):
    """Download one episode, cut it, upload the parts. Returns (post_info, items, requests) or None. Deletes the local audio."""
    m = front(post)
    mp3 = out / f"{post}.mp3"
    try:
        if not mp3.exists():
            req = urllib.request.Request(m["audio"], headers={"user-agent": "reversim-transcribe-batch/1.0 (bot)"})
            mp3.write_bytes(urllib.request.urlopen(req, timeout=180).read())
        parts = split(mp3, out, post, minutes)
        info = {"seconds": dur_of(mp3), "parts": len(parts)}
        items, reqs = {}, []
        for i, (f, off) in enumerate(parts):
            key = f"{post}__{i:03d}"
            up = cl.files.upload(file=str(f), config=types.UploadFileConfig(mime_type="audio/mpeg", display_name=key))
            while up.state.name == "PROCESSING":
                time.sleep(3); up = cl.files.get(name=up.name)
            if up.state.name != "ACTIVE":
                raise RuntimeError(f"file state {up.state.name}")
            items[key] = {"post": post, "offset": off}
            reqs.append({"key": key, "request": {"contents": [{"role": "user", "parts": [{"file_data": {"file_uri": up.uri, "mime_type": "audio/mpeg"}}, {"text": prompt(m, guests(post), (i + 1, len(parts)))}]}],
                                                  "generation_config": {"temperature": 0.0, "max_output_tokens": 16384}}})
        return post, info, items, reqs
    except Exception as e:  # dead URL, bad audio, upload failure: report and go on
        print(f"✗ {post}: {e}", flush=True)
        return None
    finally:
        for f in out.glob(f"{post}*.mp3"):
            f.unlink(missing_ok=True)


def submit(a):
    from concurrent.futures import ThreadPoolExecutor
    from google.genai import types
    cl = client()
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)
    state = {"items": {}, "posts": {}}
    reqs, failed = [], []
    with ThreadPoolExecutor(a.workers) as ex:
        for r in ex.map(lambda post: prepare(cl, types, out, post, a.chunk_min), a.ids):
            if not r: continue
            post, info, items, rq = r
            state["posts"][post] = info; state["items"].update(items); reqs += rq
            print(f"uploaded {post}: {info['parts']} parts, {info['seconds']/60:.0f} min", flush=True)
    state["failed"] = [p for p in a.ids if p not in state["posts"]]
    jsonl = out / "requests.jsonl"
    jsonl.write_text("\n".join(json.dumps(r) for r in reqs) + "\n")
    up = cl.files.upload(file=str(jsonl), config=types.UploadFileConfig(mime_type="jsonl", display_name="reversim-requests"))
    job = cl.batches.create(model=MODEL, src=up.name, config={"display_name": f"reversim-transcripts-{int(time.time())}"})
    state["job"] = job.name
    (out / "batch.json").write_text(json.dumps(state, indent=1))
    print("batch", job.name, job.state)


TS = re.compile(r"^\[(?:(\d+):)?(\d+):(\d\d)\]\s*(.*)$")


def fmt(sec):
    sec = int(sec)
    return f"{sec//3600}:{sec%3600//60:02d}:{sec%60:02d}" if sec >= 3600 else f"{sec//60:02d}:{sec%60:02d}"


MARK = re.compile(r"\[(?:(\d+):)?(\d+):(\d\d)\]")


def clean_part(text, offset, cap):
    """Split the text at each [MM:SS] mark (the model sometimes puts many paragraphs on one line), shift the times by
    `offset`, drop a paragraph whose text was already written 2 times, drop a time beyond the real length of the part.
    Returns (lines, dropped, kept)."""
    marks = list(MARK.finditer(text))
    seen, lines, dropped = {}, [], 0
    for i, m in enumerate(marks):
        end = marks[i + 1].start() if i + 1 < len(marks) else len(text)
        body = text[m.end():end].strip()
        s = int(m.group(1) or 0) * 3600 + int(m.group(2)) * 60 + int(m.group(3))
        if not body or s > cap + 5:
            dropped += 1; continue
        key = re.sub(r"^\*\*[^*]*\*\*:?\s*", "", body)
        seen[key] = seen.get(key, 0) + 1
        if (seen[key] > 2 and len(key) > 12) or (lines and lines[-1][1] == body):
            dropped += 1; continue
        lines.append((offset + s, body))
    return lines, dropped, len(lines)


def collect(a):
    cl = client()
    out = Path(a.out)
    state = json.loads((out / "batch.json").read_text())
    while True:
        job = cl.batches.get(name=state["job"])
        print(job.state.name, flush=True)
        if job.state.name in ("JOB_STATE_SUCCEEDED", "JOB_STATE_FAILED", "JOB_STATE_CANCELLED", "JOB_STATE_EXPIRED"): break
        if not a.wait: return
        time.sleep(60)
    if job.state.name != "JOB_STATE_SUCCEEDED":
        sys.exit(f"batch ended: {job.state.name} {getattr(job, 'error', '')}")
    data = cl.files.download(file=job.dest.file_name).decode()
    total_in = total_out = 0
    per_post = {p: {"lines": [], "dropped": 0, "bad_parts": [], "got": 0} for p in state["posts"]}
    for line in data.splitlines():
        r = json.loads(line)
        key = r["key"]; it = state["items"][key]; post = it["post"]
        resp = r.get("response") or {}
        try:
            text = "".join(x.get("text", "") for x in resp["candidates"][0]["content"]["parts"])
        except Exception:
            per_post[post]["bad_parts"].append(key); continue
        u = resp.get("usageMetadata", {})
        total_in += u.get("promptTokenCount", 0); total_out += u.get("candidatesTokenCount", 0) + u.get("thoughtsTokenCount", 0)
        offs = sorted(v["offset"] for v in state["items"].values() if v["post"] == post) + [state["posts"][post]["seconds"]]
        cap = offs[offs.index(it["offset"]) + 1] - it["offset"]
        lines, dropped, kept = clean_part(text, it["offset"], cap)
        pp = per_post[post]; pp["got"] += 1
        pp["lines"] += lines; pp["dropped"] += dropped
        if dropped > 0.2 * max(1, kept + dropped) or (kept < 2 and cap > 60):
            pp["bad_parts"].append(key)
    for post, pp in per_post.items():
        lines = sorted(pp["lines"], key=lambda x: x[0])
        secs = state["posts"][post]["seconds"]
        last = lines[-1][0] if lines else 0
        parts = state["posts"][post]["parts"]
        status = "ok" if not pp["bad_parts"] and pp["got"] == parts and abs(secs - last) <= MAX_DRIFT * 2 else "CHECK"
        (out / f"{post}.md").write_text("\n".join(f"[{fmt(s)}] {b}" for s, b in lines) + "\n", encoding="utf8")
        print(f"{status:5} {post}: {len(lines)} paragraphs, {pp['dropped']} repeated lines dropped, bad parts {pp['bad_parts']}, last timestamp {secs-last:+.0f} s from the end")
    print(f"tokens in {total_in:,} out {total_out:,}; cost ${(total_in*PRICE_IN+total_out*PRICE_OUT)/1e6*BATCH:.3f} (Batch)")


p = argparse.ArgumentParser()
s = p.add_subparsers(dest="cmd", required=True)
x = s.add_parser("submit"); x.add_argument("--out", required=True); x.add_argument("--chunk-min", type=int, default=10); x.add_argument("--workers", type=int, default=6); x.add_argument("ids", nargs="+"); x.set_defaults(f=submit)
y = s.add_parser("collect"); y.add_argument("--out", required=True); y.add_argument("--wait", action="store_true"); y.set_defaults(f=collect)
a = p.parse_args(); a.f(a)
