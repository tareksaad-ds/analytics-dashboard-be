# Mini Dashboard — Backend

Backend API for a mini analytics dashboard. It exposes sales/order analytics endpoints backed by PostgreSQL (via Prisma) and cached with Redis for fast repeat reads.

## Tech stack

- **Runtime**: Node.js + TypeScript (`tsx` for dev)
- **Framework**: Express 5
- **Database**: PostgreSQL, accessed via Prisma ORM (`@prisma/client` + `@prisma/adapter-pg`)
- **Cache**: Redis (response caching + service-level caching)

## Data model

Two Prisma models (`prisma/schema.prisma`):

- **Product** — `id`, `name`, `category`, `price`, `createdAt`; has many `Order`s
- **Order** — `id`, `quantity`, `totalAmount`, `status` (default `COMPLETED`), `createdAt`, linked to a `Product`

## API endpoints

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/analytics/overview` | Total revenue, average order value, completed order count, and total order count |
| GET | `/api/analytics/sales-by-product` | Quantity and revenue totals grouped by product, sorted by revenue descending |

Both endpoints:
- Only consider orders with `status: COMPLETED`.
- Are cached — both at the route level (`cacheMiddleware`, keyed by request URL) and inside `AnalyticsService` (keyed by a fixed cache key) — for 60 seconds in Redis.
- Return `{ success: true, data }` on success or `{ success: false, error }` with a 500 status on failure.

## Project structure

```
src/
  index.ts                     # Express app + route definitions
  config/redis.ts              # Redis client setup
  middleware/redis-middleware.ts  # Generic response-caching middleware
  services/analyics.service.ts    # Analytics queries (Prisma) + Redis caching
prisma/
  schema.prisma                # Product / Order models
  seed.ts                      # Seeds 5 products and 10,000 randomized orders
docker-compose.yml             # Local Postgres + Redis containers
```

## Getting started

### 1. Start Postgres and Redis

```bash
docker-compose up -d
```

This starts:
- PostgreSQL on `localhost:5432` (db: `dashboard_dev`, user/pass: `postgres`/`<your-db-password>`, as set in `docker-compose.yml`)
- Redis on `localhost:6379`

### 2. Configure environment variables

Create a `.env` file with:

```
DATABASE_URL=postgresql://postgres:<your-db-password>@localhost:5432/dashboard_dev
REDIS_HOST=localhost
REDIS_PORT=6379
```

### 3. Install dependencies

```bash
npm install
```

### 4. Run migrations and seed data

```bash
npx prisma migrate dev
npx prisma db seed
```

The seed script creates 5 sample products and 10,000 randomly generated orders spread over the past year.

### 5. Start the dev server

```bash
npm run dev
```

The server starts on `http://localhost:3000` by default (override with `PORT`).

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run the server in watch mode with `tsx` |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled server from `dist/` |
