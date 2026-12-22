-- Episode archive for the MCP server. `make mcp-full` drops and fills these tables (scripts/mcp-export.mjs writes seed.sql); `make mcp-update` sends only the changes.
DROP TABLE IF EXISTS episodes_fts;
DROP TABLE IF EXISTS passages_fts;
DROP TABLE IF EXISTS passages;
DROP TABLE IF EXISTS episodes;
DROP TABLE IF EXISTS topics;
DROP TABLE IF EXISTS guests;
DROP TABLE IF EXISTS links;
DROP TABLE IF EXISTS predictions;
DROP TABLE IF EXISTS meta;

CREATE TABLE episodes (
  id TEXT PRIMARY KEY,          -- post id, for example 2026-11-522-company-brain-with-shmulik-from-lusha
  number INTEGER,               -- episode number, NULL for specials
  title TEXT NOT NULL,
  date TEXT NOT NULL,           -- YYYY-MM-DD
  url TEXT NOT NULL,
  audio_url TEXT,
  seconds INTEGER,
  kind TEXT, guests TEXT, companies TEXT, topics TEXT, hook TEXT,
  notes TEXT NOT NULL,          -- show notes as plain text
  has_transcript INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;
CREATE INDEX episodes_number ON episodes(number);
CREATE INDEX episodes_date ON episodes(date);

-- A passage is about one minute of the transcript.
CREATE TABLE passages (
  rowid INTEGER PRIMARY KEY,
  episode_id TEXT NOT NULL,
  start INTEGER NOT NULL,       -- seconds from the start of the audio
  text TEXT NOT NULL            -- "speaker: words" lines
);
CREATE INDEX passages_episode ON passages(episode_id, start);

-- Trigram tokens find Hebrew words with prefixes (ה, ו, ב, ש...) and parts of English terms.
CREATE VIRTUAL TABLE episodes_fts USING fts5(id UNINDEXED, title, guests, companies, hook, notes, tokenize = 'trigram');
CREATE VIRTUAL TABLE passages_fts USING fts5(text, content = 'passages', content_rowid = 'rowid', tokenize = 'trigram');

-- Synthesis pages, guests, links and the predictions ledger (all small; no full-text index, searched with LIKE).
CREATE TABLE topics (key TEXT PRIMARY KEY, label TEXT NOT NULL, episodes INTEGER NOT NULL, overview TEXT NOT NULL, views TEXT, start_here TEXT, url TEXT NOT NULL) WITHOUT ROWID;
CREATE TABLE guests (name TEXT PRIMARY KEY, name_en TEXT, company TEXT, role TEXT, episodes TEXT NOT NULL) WITHOUT ROWID;  -- episodes: JSON list of episode ids
CREATE TABLE links (episode_id TEXT NOT NULL, url TEXT NOT NULL, text TEXT, domain TEXT, kind TEXT, time INTEGER);
CREATE INDEX links_episode ON links(episode_id);
CREATE TABLE predictions (episode_id TEXT NOT NULL, n INTEGER NOT NULL, by TEXT, text TEXT NOT NULL, sec INTEGER, about_year TEXT, topic TEXT, status TEXT NOT NULL, evidence TEXT, sources TEXT);  -- only statuses that Ran approved

-- One row for each unit of content (ep:<post id>, topics, guests) with a hash of what was written. `make mcp-update` sends only the units whose hash changed.
CREATE TABLE meta (unit TEXT PRIMARY KEY, hash TEXT NOT NULL) WITHOUT ROWID;
