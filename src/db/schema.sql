-- Phase 1 core schema

CREATE TABLE IF NOT EXISTS assets (
  asset_id        BIGINT PRIMARY KEY,
  name            TEXT,
  unit_name       TEXT,
  decimals        INT NOT NULL DEFAULT 0,
  total           NUMERIC,
  creator         TEXT,
  manager         TEXT,
  reserve         TEXT,
  freeze          TEXT,
  clawback        TEXT,
  created_at_round BIGINT,
  created_at      TIMESTAMPTZ,
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pools (
  id              BIGSERIAL PRIMARY KEY,
  asset_1_id      BIGINT NOT NULL,
  asset_2_id      BIGINT NOT NULL,
  pool_address    TEXT,
  app_id          BIGINT,
  dex             TEXT NOT NULL,          -- tinyman | pact | other
  created_at_round BIGINT,
  created_at      TIMESTAMPTZ,
  UNIQUE (asset_1_id, asset_2_id, dex)
);

CREATE TABLE IF NOT EXISTS swaps (
  txid            TEXT PRIMARY KEY,
  round           BIGINT NOT NULL,
  timestamp       TIMESTAMPTZ NOT NULL,
  pool_id         BIGINT REFERENCES pools(id),
  asset_in_id     BIGINT,
  asset_out_id    BIGINT,
  amount_in       NUMERIC,
  amount_out      NUMERIC,
  sender          TEXT,
  dex             TEXT NOT NULL,
  raw             JSONB,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_swaps_round ON swaps(round);
CREATE INDEX IF NOT EXISTS idx_swaps_sender ON swaps(sender);
CREATE INDEX IF NOT EXISTS idx_swaps_asset_in ON swaps(asset_in_id);
CREATE INDEX IF NOT EXISTS idx_swaps_asset_out ON swaps(asset_out_id);

CREATE TABLE IF NOT EXISTS creators (
  address         TEXT PRIMARY KEY,
  first_seen_at   TIMESTAMPTZ,
  launch_count    INT DEFAULT 0,
  notes           TEXT,
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tracked_tokens (
  id              BIGSERIAL PRIMARY KEY,
  asset_id        BIGINT NOT NULL REFERENCES assets(asset_id),
  group_id        BIGINT,                 -- Telegram chat id later
  pool_id         BIGINT REFERENCES pools(id),
  min_buy_algo    NUMERIC DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (asset_id, group_id)
);

CREATE TABLE IF NOT EXISTS posted_launches (
  id              BIGSERIAL PRIMARY KEY,
  asset_id        BIGINT NOT NULL,
  launchpad       TEXT,
  grade           CHAR(1),
  reasons         JSONB,
  posted_at       TIMESTAMPTZ DEFAULT NOW(),
  rejected        BOOLEAN DEFAULT FALSE,
  reject_reason   TEXT
);

CREATE TABLE IF NOT EXISTS ingestion_state (
  key             TEXT PRIMARY KEY,
  value           TEXT NOT NULL,
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Seed last processed round so we can resume
INSERT INTO ingestion_state (key, value)
VALUES ('last_processed_round', '0')
ON CONFLICT (key) DO NOTHING;
