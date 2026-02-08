# Email Cadence Assessment (Next.js + NestJS + Temporal)

Monorepo:

- `apps/web` (Next.js)
- `apps/api` (NestJS)
- `apps/worker` (Temporal worker)
- `packages/contracts` (shared types + runtime assertions)

## Temporal

This project assumes a Temporal server is already running.

### Quick start (Docker dev server)

```bash
docker run --rm --name temporal-dev -p 7233:7233 -p 8233:8233 temporalio/temporal:latest server start-dev
```
