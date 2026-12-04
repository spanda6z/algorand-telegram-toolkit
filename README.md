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
- **Algorand**: official Indexer + Vestige/Nodely price API
- **Config**: environment variables only

## Phase Status

| Phase | Focus | Status |
|-------|-------|--------|
| 1 | Foundation (ingestion reliable) | Done |
| 2 | Scanner MVP | **In progress** |
| 3 | Buy alert bot | Pending |
| 4 | Launch channel | Pending |
| 5 | Growth (premium, ads, more pads) | Pending |

## Quick Start

```bash
cp .env.example .env
# set DATABASE_URL, REDIS_URL, TELEGRAM_BOT_TOKEN_SCANNER

docker compose up -d
npm install
npm run db:migrate

# Terminal 1 – keep ingestion running (optional for scan)
npm run worker:ingestion

# Terminal 2 – scanner bot
npm run bot:scanner
```

### Scanner commands (Phase 2)

- `/scan <ASA ID>` – compact report (price, mcap, liquidity estimate, grade, creator flags) + inline buttons (chart, swap, explorer, watch)
- `/holders`, `/lp`, `/creator`, `/watch`, `/trending`, `/new` – stubs (coming next)

Target: reply under 3 seconds using Vestige + Indexer (no heavy on-chain walks yet).

### Environment

See `.env.example`. Key vars:

- `DATABASE_URL`
- `REDIS_URL`
- `ALGORAND_INDEXER_URL` (default public node is fine)
- `VESTIGE_API_URL` (default Nodely drop-in)
- `TELEGRAM_BOT_TOKEN_SCANNER`

### Health

```bash
npm run health
```

## Project Layout

```
src/
  config/
  db/
  engine/
    ingestion/     # block watcher, swap decoder
    prices/        # Vestige / Nodely
    assets/        # snapshot + resolve
    rugcheck/      # pure rule functions
  products/
    scanner/       # bot + report formatter
  workers/
  lib/
tests/
```

## Rug-check Rules (live)

| Rule | Weight | Status |
|------|--------|--------|
| freeze address set | 20 | live |
| clawback address set | 25 | live |
| manager address active | 10 | live |
| reserve address active | 5 | live |
| top-holder concentration | — | Phase 3+ |
| liquidity vs mcap | — | Phase 3+ |
| LP ownership | — | Phase 3+ |
| creator history | — | Phase 3+ |
| copycat name/ticker | — | Phase 3+ |

Every rule is a separate, unit-tested function.

## Development Notes

- All node / API calls use retry with exponential backoff.
- Structured logging (pino).
- Transactions deduplicated by `txid`.
- Phase gates: stop after each phase for review.

## License

MIT
