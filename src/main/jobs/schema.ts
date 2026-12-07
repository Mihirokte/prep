// A copy of job-crawler's jobcrawler/schema.sql (version 1), used only to build
// synthetic test databases. The app itself never writes the Job Crawler database.
export const SCHEMA_SQL = `
-- Job Crawler SQLite schema, version 1.
-- This file is the contract between the engine, the sources, the Telegram
-- intake and the macOS app. Change it only through a new numbered migration
-- (jobcrawler/migrations/NNN_*.sql) and bump schema_version.
-- All timestamps are ISO-8601 UTC strings ("2026-09-01T07:00:00Z").
-- All *_json columns hold a JSON object or array, never NULL-vs-"" ambiguity:
-- use '{}' or '[]' for empty.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schema_version (
  version    INTEGER PRIMARY KEY,
  applied_at TEXT NOT NULL
);

-- One pipeline run (scheduled, manual from the app/CLI, or triggered by intake).
CREATE TABLE IF NOT EXISTS runs (
  id           TEXT PRIMARY KEY,                -- "run_20260901T070000Z_ab12"
  trigger      TEXT NOT NULL CHECK (trigger IN ('schedule','manual','intake','test')),
  started_at   TEXT NOT NULL,
  finished_at  TEXT,
  status       TEXT NOT NULL CHECK (status IN ('running','ok','partial','failed','cancelled')),
  summary_json TEXT NOT NULL DEFAULT '{}'       -- counts per stage, per segment
);

-- One collector inside one run.
CREATE TABLE IF NOT EXISTS source_runs (
  run_id      TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  source      TEXT NOT NULL,                    -- collector name, e.g. "greenhouse"
  source_group TEXT NOT NULL CHECK (source_group IN ('open','signals','browser','intake')),
  started_at  TEXT NOT NULL,
  finished_at TEXT,
  status      TEXT NOT NULL CHECK (status IN ('running','ok','partial','failed','skipped')),
  fetched     INTEGER NOT NULL DEFAULT 0,       -- raw items written
  errors      INTEGER NOT NULL DEFAULT 0,
  error_text  TEXT,                             -- last error, human readable
  PRIMARY KEY (run_id, source)
);

-- Untouched fetched payloads. The bytes live on disk under raw/<path>.
CREATE TABLE IF NOT EXISTS raw_items (
  id           TEXT PRIMARY KEY,                -- sha256 of (source, url, content)
  run_id       TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  source       TEXT NOT NULL,
  fetched_at   TEXT NOT NULL,
  url          TEXT,
  content_type TEXT NOT NULL,                   -- "application/json", "text/html", ...
  path         TEXT NOT NULL,                   -- relative to <home>/raw/
  bytes        INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS raw_items_run ON raw_items(run_id, source);

-- What happened to each raw item at each stage. The app's "journey" view.
CREATE TABLE IF NOT EXISTS stage_events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id      TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  raw_item_id TEXT REFERENCES raw_items(id) ON DELETE CASCADE,
  source      TEXT NOT NULL,
  stage       TEXT NOT NULL CHECK (stage IN ('source','parse','extract','classify','store')),
  status      TEXT NOT NULL CHECK (status IN ('ok','skipped','error')),
  started_at  TEXT NOT NULL,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  agent       TEXT,                             -- "claude", "codex", "agy", ... or NULL for rule-based
  detail_json TEXT NOT NULL DEFAULT '{}',       -- stage output summary / record ids produced
  error_text  TEXT
);
CREATE INDEX IF NOT EXISTS stage_events_run ON stage_events(run_id, stage, status);
CREATE INDEX IF NOT EXISTS stage_events_raw ON stage_events(raw_item_id);

CREATE TABLE IF NOT EXISTS companies (
  id            TEXT PRIMARY KEY,               -- slug of normalized domain, else of name
  name          TEXT NOT NULL,
  domain        TEXT,
  segment       TEXT CHECK (segment IN ('big','startup','tiny')),
  stage         TEXT CHECK (stage IN ('idea','pre_seed','seed','series_a','series_b_plus','growth','public','unknown')),
  headcount_est INTEGER,
  hq            TEXT,
  funding_json  TEXT NOT NULL DEFAULT '[]',     -- [{round, amount_usd, date, source_url}]
  links_json    TEXT NOT NULL DEFAULT '{}',     -- {careers, linkedin, x, crunchbase, producthunt, yc}
  first_seen    TEXT NOT NULL,
  last_seen     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS people (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  headline    TEXT,
  company_id  TEXT REFERENCES companies(id),
  links_json  TEXT NOT NULL DEFAULT '{}',       -- {linkedin, x, github, site, email}
  first_seen  TEXT NOT NULL,
  last_seen   TEXT NOT NULL
);

-- Evidence that is not itself a job posting: a round, a launch, a hiring
-- post, a founder describing an idea they have not built yet.
CREATE TABLE IF NOT EXISTS signals (
  id          TEXT PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('funding','launch','hiring_post','founder_idea')),
  company_id  TEXT REFERENCES companies(id),
  person_id   TEXT REFERENCES people(id),
  raw_item_id TEXT REFERENCES raw_items(id) ON DELETE SET NULL,
  observed_at TEXT NOT NULL,
  url         TEXT,
  summary     TEXT NOT NULL,
  data_json   TEXT NOT NULL DEFAULT '{}'
);

-- Something you could apply to or reach out about.
CREATE TABLE IF NOT EXISTS opportunities (
  id           TEXT PRIMARY KEY,                -- dedupe key: sha1(company_id|normalized title|profile)
  company_id   TEXT REFERENCES companies(id),
  person_id    TEXT REFERENCES people(id),      -- founder/poster when there is no company yet
  title        TEXT NOT NULL,
  profile      TEXT NOT NULL DEFAULT 'founding_engineer',
  segment      TEXT CHECK (segment IN ('big','startup','tiny')),
  location     TEXT,
  remote       TEXT CHECK (remote IN ('remote','hybrid','onsite','unknown')),
  comp_json    TEXT NOT NULL DEFAULT '{}',      -- {min, max, currency, equity}
  stack_json   TEXT NOT NULL DEFAULT '[]',
  description  TEXT,
  url          TEXT,
  fit_score    REAL,                            -- 0..1 against the profile
  fit_reason   TEXT,
  status       TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','seen','saved','queued_apply','applied','dismissed','archived')),
  source       TEXT NOT NULL,
  raw_item_id  TEXT REFERENCES raw_items(id) ON DELETE SET NULL,
  first_seen   TEXT NOT NULL,
  last_seen    TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS opp_segment ON opportunities(segment, fit_score DESC);
CREATE INDEX IF NOT EXISTS opp_status ON opportunities(status);

-- Ways to apply or reach out, one row per route.
CREATE TABLE IF NOT EXISTS apply_routes (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  opportunity_id TEXT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
  kind           TEXT NOT NULL CHECK (kind IN ('ats','careers_page','email','linkedin_dm','x_dm','form','warm_intro')),
  target         TEXT NOT NULL,                 -- URL, address or handle
  note           TEXT,
  UNIQUE (opportunity_id, kind, target)
);

-- Everything you send in (Telegram, the app, the CLI).
CREATE TABLE IF NOT EXISTS intake (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  channel        TEXT NOT NULL CHECK (channel IN ('telegram','app','cli')),
  chat_id        TEXT,
  message_id     TEXT,
  received_at    TEXT NOT NULL,
  text           TEXT NOT NULL,
  url            TEXT,
  intent         TEXT NOT NULL CHECK (intent IN ('store','apply','applied','unknown')),
  status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','processed','error')),
  opportunity_id TEXT REFERENCES opportunities(id),
  error_text     TEXT,
  UNIQUE (channel, chat_id, message_id)
);

-- Your applications and where each one stands.
CREATE TABLE IF NOT EXISTS applications (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  opportunity_id TEXT NOT NULL REFERENCES opportunities(id),
  state          TEXT NOT NULL CHECK (state IN ('preparing','awaiting_confirm','applied','interview','offer','rejected','withdrawn')),
  via            TEXT,                          -- route kind used
  applied_at     TEXT,
  updated_at     TEXT NOT NULL,
  notes          TEXT,
  artifacts_json TEXT NOT NULL DEFAULT '{}'     -- {resume_pdf, cover_letter, application_dir}
);
CREATE INDEX IF NOT EXISTS applications_opp ON applications(opportunity_id);

INSERT OR IGNORE INTO schema_version (version, applied_at) VALUES (1, strftime('%Y-%m-%dT%H:%M:%SZ','now'));
`

// A copy of jobcrawler/migrations/002_prompts.sql as the Career v2 contract
// fixes it (docs/briefs/v2-_common.md in job-crawler). Test databases only.
export const MIGRATION_002_SQL = `
CREATE TABLE prompts (id INTEGER PRIMARY KEY, version INTEGER NOT NULL UNIQUE, text TEXT NOT NULL,
  query_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 0);
CREATE TABLE prompt_matches (prompt_id INTEGER NOT NULL REFERENCES prompts(id), opportunity_id TEXT NOT NULL REFERENCES opportunities(id) ON DELETE CASCADE,
  score REAL NOT NULL, reason TEXT NOT NULL, run_id TEXT REFERENCES runs(id), matched_at TEXT NOT NULL, PRIMARY KEY (prompt_id, opportunity_id));
CREATE TABLE prompt_answers (prompt_id INTEGER NOT NULL REFERENCES prompts(id), run_id TEXT NOT NULL REFERENCES runs(id),
  created_at TEXT NOT NULL, answer TEXT NOT NULL,
  agent TEXT, PRIMARY KEY (prompt_id, run_id));
ALTER TABLE runs ADD COLUMN prompt_id INTEGER REFERENCES prompts(id);
INSERT OR IGNORE INTO schema_version (version, applied_at) VALUES (2, strftime('%Y-%m-%dT%H:%M:%SZ','now'));
`
