# Post-production defaults — override on the command line:
#   make produce EPISODE=514 TITLE="My Episode" SLUG=my-episode DATE=2026-05-01
EPISODE  ?=
TITLE    ?=
SLUG     ?= episode-$(EPISODE)
DATE     ?= $(shell date +%Y-%m-%d)
TAGS        ?=
COVER_IMAGE ?=
NOTES       ?=
TRANSCRIPT  ?=
# Cold open: ask (default, shows the quotes and asks) | auto | off
COLD_OPEN   ?=
WORKDIR  ?= /tmp/reversim-$(EPISODE)
# Source recording — provide ONE of:
#   INPUT=/path/to/file.{mp3,wav}   for a pre-mixed file (e.g. from Riverside)
#   BAND_DIR=/path/to/*.band        for raw GarageBand WAV tracks (auto-detected if empty)
INPUT    ?=
BAND_DIR ?= $(if $(INPUT),,$(shell find $(HOME)/Music/GarageBand -maxdepth 1 -name "reversim$(EPISODE)*.band" | head -1))
INTRO    ?= assets/intro.mp3
OUTRO    ?= assets/outro.mp3

# Source argument passed to post-production.mjs
_source-args = $(if $(INPUT),--input "$(INPUT)",--mix-wavs "$(BAND_DIR)")

# Derived names
MP3_NAME  = reversim$(EPISODE)-$(shell echo $(SLUG) | tr '-' '_').mp3
AUDIO_URL = https://m2.reversim.com/$(MP3_NAME)

.PHONY: help install dev build build-pages preview migrate validate audit rss-compare verify clean \
        wiki-new wiki-weekly wiki-synth-update mcp-full publish produce produce-mix produce-audio produce-transcribe produce-post produce-upload produce-social \
        audio-meta transcribe-backfill mcp-update

help:
	@echo "Site targets:"
	@echo "  install      Install dependencies"
	@echo "  dev          Run local dev server"
	@echo "  build        Build production site"
	@echo "  build-pages  Build for GitHub Pages (www.reversim.com)"
	@echo "  preview      Preview production build"
	@echo "  migrate      Migrate posts from Blogger"
	@echo "  validate     Validate migration counts"
	@echo "  audit        Audit migration quality"
	@echo "  rss-compare  Compare source RSS vs generated feeds"
	@echo "  verify       Run full verification suite"
	@echo "  clean        Remove build artifacts"
	@echo ""
	@echo "Post-production targets (require EPISODE=NNN TITLE='...' SLUG=slug):"
	@echo "  produce            Full pipeline: mix → audio → transcribe → cold open → post → upload → MCP update"
	@echo "                     COLD_OPEN=ask|auto|off controls the teaser before the intro"
	@echo "  produce-mix        Mix GarageBand WAV tracks into a single MP3"
	@echo "  produce-audio      Add intro/outro, normalize"
	@echo "  produce-transcribe Transcribe with Gemini, save transcript"
	@echo "  produce-post       Generate Hebrew blog post from transcript"
	@echo "  produce-upload     Upload processed MP3 to R2 (m2.reversim.com) + S3 backup"
	@echo "  produce-social     Generate Twitter/LinkedIn/Facebook posts"
	@echo ""
	@echo "Catalog targets:"
	@echo "  audio-meta           Measure size and duration of new audio files (for the feed)"
	@echo "  mcp-update           Send all episodes and transcripts to the MCP server (runs at the end of produce)"
	@echo "  transcribe-backfill  Transcribe old episodes that have no transcript (LIMIT=5)"
	@echo ""
	@echo "Example:"
	@echo "  make produce EPISODE=514 TITLE='כותרת פרק' SLUG=my-episode TAGS=tag1 COVER_IMAGE=/images/ep514.jpg \\"
	@echo "       NOTES='https://docs.google.com/document/d/<id>/edit' INPUT=/path/to/riverside.wav"

install:
	npm install

dev:
	npm run dev

build:
	npm run build

build-pages:
	npm run build

preview:
	npm run preview

migrate:
	npm run migrate:blogger

validate:
	npm run migrate:validate

audit:
	npm run migrate:audit

rss-compare:
	npm run rss:compare

verify:
	npm test
	$(MAKE) audit
	$(MAKE) build-pages
	$(MAKE) rss-compare

clean:
	rm -rf dist .astro

# ── Post-production ──────────────────────────────────────────────────────────

_check-episode:
	@test -n "$(EPISODE)" || (echo "ERROR: EPISODE is required  (e.g. make produce EPISODE=513 TITLE='...' SLUG=slug)"; exit 1)
	@test -n "$(TITLE)"   || (echo "ERROR: TITLE is required"; exit 1)
	@test -n "$(SLUG)"    || (echo "ERROR: SLUG is required"; exit 1)
	@test -n "$(INPUT)$(BAND_DIR)" || (echo "ERROR: provide INPUT=/path/to/file.{mp3,wav} or BAND_DIR=/path/to/*.band (no GarageBand project auto-detected for episode $(EPISODE))"; exit 1)

_post-production-args = \
	--episode $(EPISODE) \
	--title "$(TITLE)" \
	--date $(DATE) \
	--slug $(SLUG) \
	--workdir $(WORKDIR) \
	--intro "$(INTRO)" \
	--outro "$(OUTRO)" \
	$(if $(TAGS),--tags "$(TAGS)") \
	$(if $(COVER_IMAGE),--cover-image "$(COVER_IMAGE)") \
	$(if $(NOTES),--notes "$(NOTES)") \
	$(if $(TRANSCRIPT),--transcript "$(TRANSCRIPT)") \
	$(if $(COLD_OPEN),--cold-open $(COLD_OPEN))

produce-mix: _check-episode
	@set -a && . ./.env && set +a && \
	node scripts/post-production.mjs $(_post-production-args) \
		$(_source-args) \
		--skip-audio --skip-transcribe --skip-post --skip-upload --skip-social

produce-audio: _check-episode
	@set -a && . ./.env && set +a && \
	node scripts/post-production.mjs $(_post-production-args) \
		$(_source-args) \
		--skip-mix --skip-transcribe --skip-post --skip-upload --skip-social

produce-transcribe: _check-episode
	@set -a && . ./.env && set +a && \
	node scripts/post-production.mjs $(_post-production-args) \
		$(_source-args) \
		--skip-mix --skip-audio --skip-post --skip-upload --skip-social

produce-post: _check-episode
	@set -a && . ./.env && set +a && \
	node scripts/post-production.mjs $(_post-production-args) \
		$(_source-args) \
		--skip-mix --skip-audio --skip-transcribe --skip-upload --skip-social

produce-upload: _check-episode
	@set -a && . ./.env && set +a && \
	node scripts/post-production.mjs $(_post-production-args) \
		$(_source-args) \
		--skip-mix --skip-audio --skip-transcribe --skip-post --skip-social

produce-social: _check-episode
	@set -a && . ./.env && set +a && \
	node scripts/post-production.mjs $(_post-production-args) \
		$(_source-args) \
		--skip-mix --skip-audio --skip-transcribe --skip-post --skip-upload

# Everything for a new episode, in one command: audio, transcript, post, upload, catalog, wiki (entry and overview
# pages), MCP database (only the changes), then commit and push (the push deploys the site). A failed step shows a
# warning and the next steps still run; run `make produce` again with the same values, it skips the work that is done.
produce: _check-episode
	@node scripts/check-cover.mjs --episode $(EPISODE) --cover "$(COVER_IMAGE)"
	@set -a && . ./.env && set +a && \
	node scripts/post-production.mjs $(_post-production-args) \
		$(_source-args)
	@set -a && . ./.env && set +a && node scripts/catalog.mjs || echo "WARNING: the catalog update failed. Run 'node scripts/catalog.mjs' again."
	@$(MAKE) --no-print-directory wiki-new || echo "WARNING: the wiki update failed. Run 'make wiki-new' again (it skips the work that is done)."
	@$(MAKE) --no-print-directory mcp-update || echo "WARNING: the MCP update failed. Run 'make mcp-update' again."
	@$(MAKE) --no-print-directory publish MESSAGE="Episode $(EPISODE): $(TITLE)"

# Commit and push the content of new episodes (posts, transcripts, data, wiki, images). The push deploys the site.
MESSAGE ?= Content update
publish:
	@node scripts/check-cover.mjs
	@test "`git rev-parse --abbrev-ref HEAD`" = main || (echo "publish: not on main, nothing pushed"; exit 1)
	@git add src/content/posts transcripts src/data wiki/data public/images
	@if git diff --cached --quiet; then echo "publish: nothing new to commit"; else git commit -q -m "$(MESSAGE)" && echo "publish: committed"; fi
	@git push -q && echo "publish: pushed; the site deploys in about 10 minutes (https://github.com/reversim/podcast/actions)"

# ── LLM wiki ─────────────────────────────────────────────────────────────────

# One wiki entry for each episode that has none (Gemini Flash batch, about 1 cent), then the topic, year and
# series overview pages that the new episodes belong to (Gemini Flash, checked like `wiki-synth.py put`). Runs inside `make produce`.
wiki-new:
	@set -a && . ./.env && set +a && \
	uv run --with google-genai python3 scripts/build-wiki.py submit && \
	uv run --with google-genai python3 scripts/build-wiki.py collect --wait
	python3 scripts/wiki-audit.py --fix
	python3 scripts/wiki-synth.py series
	@$(MAKE) --no-print-directory wiki-synth-update

# Overview pages (topic, year, series) whose episode list changed since they were written.
wiki-synth-update:
	@set -a && . ./.env && set +a && \
	uv run -q --with google-genai python3 scripts/wiki-synth.py update

# Weekly check: new entries, audit, and a list of what needs a human or a Claude run (synthesis pages, predictions).
wiki-weekly: wiki-new
	@echo "--- synthesis pages that are out of date:"; python3 scripts/wiki-synth.py stale
	@echo "--- synthesis pages not written yet:"; python3 scripts/wiki-synth.py todo
	@echo "--- predictions waiting for approval:"; python3 scripts/wiki-predictions.py stats

# ── Catalog data ─────────────────────────────────────────────────────────────

LIMIT ?= 5

audio-meta:
	node scripts/audio-meta.mjs

# MCP server database (mcp.reversim.com): sends only the episodes, transcripts and pages that changed. Runs in `make produce`.
mcp-update:
	@node scripts/mcp-export.mjs --delta

# Drops and fills the whole MCP database (about 87,000 rows written; the free plan allows 100,000 a day). Only when the schema changes.
mcp-full:
	node scripts/mcp-export.mjs
	cd mcp && npm run --silent seed:remote

transcribe-backfill:
	@set -a && . ./.env && set +a && \
	node scripts/transcribe-backfill.mjs --limit $(LIMIT)
