# Algorand Telegram Toolkit

Shared engine + three products for Algorand Standard Assets (ASAs):

1. **Scanner Bot** – instant `/scan`, holders, LP, creator, watch, trending
2. **Launch Channel** – filtered new launches from launchpads
3. **Buy Alert Bot** – real-time buy notifications in groups

**Read-only**: bots never hold keys or funds. Covers all ASAs across Tinyman, Pact and other DEXes.

## Stack

- **Language**: TypeScript (Node 20+)
- **Telegram**: grammY
- **Database**: PostgreSQL
- **Queue / cache**: Redis (BullMQ)
- **Algorand**: official `algosdk` + public Indexer
- **Config**: environment variables only

## Phase Status

| Phase | Focus | Status |
|-------|-------|--------|
| 1 | Foundation (ingestion reliable) | **In progress** |
| 2 | Scanner MVP | Pending |
| 3 | Buy alert bot | Pending |
| 4 | Launch channel | Pending |
| 5 | Growth (premium, ads, more pads) | Pending |

## Quick Start (Phase 1)

```bash
cp .env.example .env
# edit .env with your values

docker compose up -d          # Postgres + Redis
npm install
npm run db:migrate
npm run worker:ingestion     # starts block watcher
```

### Environment

See `.env.example`. Required for Phase 1:

- `DATABASE_URL`
- `REDIS_URL`
- `ALGORAND_INDEXER_URL` (default public node is fine)
- `ALGORAND_INDEXER_TOKEN` (empty for public free endpoints)

### Health

```bash
npm run health
```

## Project Layout

```
src/
  config/          # env loading & validation
  db/              # schema, migrations, client
  engine/
    ingestion/     # block watcher, swap decoder, asset/pool detectors
    rugcheck/      # individual rule functions + grading
    prices/        # Vestige / secondary price source
  products/        # (later) scanner, launch, buy-alert
  workers/         # long-running processes
  lib/             # shared utils, logging, retry
tests/
  unit/
  integration/
```

## Rug-check Rules (stubbed in Phase 1)

Every rule is a pure, unit-testable function that returns `{ score, reason }`.

- freeze address set
- clawback address set
- manager / reserve still active
- top-holder concentration
- liquidity depth vs market cap
- LP ownership concentration
- creator wallet history / repeat launches
- copycat name or ticker

## Development Notes

- All node / API calls use retry with exponential backoff.
- Structured logging (pino).
- Transactions are deduplicated by `txid`.
- Phase gates: stop after each phase for review before continuing.

## License

MIT
