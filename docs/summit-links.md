# Summit links (stable contract)

`https://www.reversim.com/summit-links.json` is a list of `{"youtube_id", "podcast_url"}`.
Each item says which podcast audio post has the audio of the Summit talk with this YouTube id (272 talks).
The Summit site can use it to show a "listen as a podcast" link. The file only grows. Fields do not change.

How it is made: `python3 scripts/summit-join.py` matches the "Summit 20xx" posts to https://summit.reversim.com/wiki/talks.jsonl
(YouTube id in the post, then year and exact title; no guessing). It writes `src/data/summit-posts.json` and `docs/summit-join-report.md`
(3 posts without a match). Run it again after the Summit site adds talks.
The other direction (speaker -> podcast guest page) is on the guest pages: `/wiki/guests/<slug>.html` lists the Summit talks of the guest.
