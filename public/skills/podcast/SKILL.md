---
name: podcast
description: Find, read, and cite episodes of Reversim, the Hebrew podcast for software developers in Israel (רברס עם פלטפורמה, since 2009, 800+ episodes). Use when a question is about a Reversim podcast episode, guest, company, topic, or what was said in an episode.
---

# Reversim Podcast archive

Reversim ("רברס עם פלטפורמה") is a Hebrew podcast about software, run by Ran Tavory and Ori Lahav. Site: https://www.reversim.com.
You need only HTTP GET for the static pages. The MCP server needs no key.

## Entry points

| URL | Content |
|---|---|
| https://www.reversim.com/llms.txt | Index of the site. Start here. |
| https://www.reversim.com/llms-full.txt | One line for each episode: date, guests, summary. |
| https://www.reversim.com/episodes.json | Number, title, date, URL of each episode. Use it for counts. |
| https://www.reversim.com/<yyyy>/<mm>/<slug>.md | One episode: summary, show notes, and a transcript when there is one. Replace `.html` with `.md` in the page URL. |
| https://www.reversim.com/topics/<topic>.html | One of 14 topics, with its episodes. |
| https://www.reversim.com/guests.html , /companies.html | Guests and companies, each with their episodes. |
| https://www.reversim.com/start-here.html | Recommended episodes for new listeners. |
| https://mcp.reversim.com/mcp | MCP server (Streamable HTTP, read-only): `search_episodes`, `search_transcripts`, `get_episode`, `get_transcript`, `list_recent_episodes`, `list_topics`, `get_topic`, `get_guest`, `search_links`, `get_predictions`. |
| https://mcp.reversim.com/api/v1/search/episodes?query=kafka | REST API with the same tools (GET, JSON, no key). Routes: https://www.reversim.com/openapi.json |

## Which one to use

- Search by subject, guest, company, or exact words: use the MCP server, or the REST API when you have no MCP. Both search titles, show notes and transcripts.
- Counts and lists (how many episodes, per year): download `episodes.json`. Do not count by hand.
- Browse a topic or a guest: use the static pages.
- With static files only: read `llms-full.txt`, pick the episodes, then open their `.md` copies.

## Transcripts

- Only part of the archive has a transcript. More than 450 episodes have one. The posts of Summit talks and some old episodes have show notes and a summary only. The field `has_transcript` tells you. Say so when a transcript is missing. Do not guess what was said.
- Transcripts are made by a machine. Names, numbers and technical terms can be wrong. Check a detail before you quote it. Do not present a quote as exact.
- Each transcript line starts with a time, `[mm:ss]` or `[h:mm:ss]`.
- Most speech is Hebrew. English terms often appear in Latin script. Search in both scripts.

## Cite

- Give the episode title, the episode number, the date, and the page URL.
- To link to a moment, add `#t=<seconds>` to the episode page URL. `[12:34]` is `#t=754`.
- Answer in the language of the user, even when the episode is in Hebrew.
- Show notes are written by the hosts. Summaries on the site can be machine-made. Cite the source you used.

## Related: Reversim Summit

Reversim also runs a yearly conference, with talks from 2013 on. It has its own archive with transcripts and a wiki. Use its skill for conference talks:
https://summit.reversim.com/skills/transcriptions/SKILL.md

Many speakers are also podcast guests. Search the name in both archives. Cite each source with its own link. Do not mix a talk and an episode in one citation.
