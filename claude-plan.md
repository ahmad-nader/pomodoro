# PROJECT 06 — Pomodoro + Deep Work Tracker

**Status:** In progress
**Est. time:** 2–3 hrs
**Monthly cost:** $0 extra

---

## What It Does

A session timer (Pomodoro or custom duration) that logs every work session.
Dashboard shows daily/weekly streaks, total focus time, and a heatmap of
productive hours over the last 90 days.

---

## Stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router) |
| Language | TypeScript (strict mode) |
| Auth | NextAuth v5 + Google OAuth |
| ORM | Prisma (migrations only, never `db push`) |
| Database | PostgreSQL via Railway |
| Styling | Tailwind CSS |
| Charts | Recharts |
| Package manager | pnpm |

---

## Extra Dependencies

```
recharts
```

---

## Environment Variables

```env
# Database
DATABASE_URL=

# NextAuth
NEXTAUTH_URL=
NEXTAUTH_SECRET=

# Google OAuth
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

---

## File Structure

```
src/
  app/
    (auth)/
      login/page.tsx
    (dashboard)/
      page.tsx                  # Timer + today's stats
      history/page.tsx          # Session history
      stats/page.tsx            # Heatmap + streaks dashboard
    api/
      auth/[...nextauth]/route.ts
      sessions/route.ts         # POST to record completed session
      stats/route.ts            # GET daily stats for heatmap
  components/
    timer/
      PomodoroTimer.tsx         # Client component — the core timer
      TimerControls.tsx
    dashboard/
      Heatmap.tsx
      StreakCard.tsx
      FocusChart.tsx
  lib/
    auth.ts
    auth-helpers.ts
    db.ts
    utils.ts
  types/
    index.ts
prisma/
  schema.prisma
  migrations/
```

---

## Auth

Provider: **Google OAuth** via NextAuth v5

Standard files:
- `src/lib/auth.ts` — NextAuth config
- `src/lib/auth-helpers.ts` — `requireAuth()` for server components
- `src/app/api/auth/[...nextauth]/route.ts`

Session strategy: `database` (stored in Postgres via Prisma adapter).

Install: `next-auth@beta`, `@auth/prisma-adapter`

---

## Data Models

```prisma
model User {
  id            String       @id @default(cuid())
  name          String?
  email         String?      @unique
  emailVerified DateTime?
  image         String?
  sessions      WorkSession[]
  dailyStats    DailyStats[]
  // NextAuth relations...
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt
}

model WorkSession {
  id              String   @id @default(cuid())
  userId          String
  user            User     @relation(fields: [userId], references: [id])
  startedAt       DateTime
  endedAt         DateTime
  durationSeconds Int
  label           String?
  completed       Boolean  @default(true)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
}

model DailyStats {
  id           String   @id @default(cuid())
  userId       String
  user         User     @relation(fields: [userId], references: [id])
  date         DateTime
  totalSeconds Int      @default(0)
  sessionCount Int      @default(0)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  @@unique([userId, date])
}
```

---

## Core Logic

### Timer (client-side, local-first)

1. On timer start → write `{ startedAt, durationSeconds, label }` to `localStorage` immediately
2. On every page load → check `localStorage` for an in-progress session
3. If `startedAt + durationSeconds > now()` → resume timer from the correct elapsed position
4. If `startedAt + durationSeconds < now()` → session completed while tab was closed →
   silently `POST /api/sessions`, clear `localStorage`
5. Timer countdown runs in a `useEffect` interval; no server involvement until completion

### Session Completion

`POST /api/sessions` — validates with Zod, then in a **single Prisma transaction**:
1. Creates `WorkSession` row
2. Upserts `DailyStats` for today:

```sql
INSERT INTO "DailyStats" (userId, date, totalSeconds, sessionCount)
VALUES ($1, $2, $3, 1)
ON CONFLICT (userId, date) DO UPDATE SET
  totalSeconds = "DailyStats".totalSeconds + EXCLUDED.totalSeconds,
  sessionCount = "DailyStats".sessionCount + 1
```

### Dashboard Queries

- **Streak:** query `DailyStats` ordered by date DESC, count consecutive days with `sessionCount > 0`
- **Total focus time:** `SELECT SUM(totalSeconds) FROM DailyStats WHERE userId = $1`
- **Heatmap:** `SELECT date, totalSeconds FROM DailyStats WHERE userId = $1 AND date >= NOW() - INTERVAL '90 days'` → map to a 13×7 grid

---

## API Routes

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/sessions` | required | Record a completed session + upsert DailyStats |
| GET | `/api/stats` | required | Return 90 days of DailyStats for heatmap |

Both routes validate input with Zod before touching the database.

---

## System Design Concepts

### 1. Materialized Aggregates

**The problem:** "Total focus time this week" requires scanning all `WorkSession` rows
for the user and summing `durationSeconds`. With 1,000 sessions this is fast. With
100,000 it degrades. It runs on every dashboard load. This does not scale.

**The implementation:** `DailyStats` is a pre-computed summary table. Updated in the
same transaction as the session insert via upsert. Dashboard queries always hit at
most 90 rows per user, regardless of total history depth.

**This pattern underlies:** Twitter follower counts, YouTube view counts, e-commerce
inventory levels — any counter read frequently but computed from high-volume writes.

**Interview question:** "How do you display aggregate stats on a dashboard without slow queries over huge tables?"

---

### 2. Local-First Design & Client Resilience

**The problem:** A timer that resets on tab close is unusable. Timer state must
survive page reloads, network drops, and browser crashes.

**The implementation:**
1. Start → write `{ startedAt, durationSeconds, label }` to `localStorage` immediately
2. Every page load → check for in-progress session in `localStorage`
3. `startedAt + durationSeconds > now()` → resume at correct position
4. `startedAt + durationSeconds < now()` → silently POST completed session, clear storage

**The principle:** Client = source of truth for in-progress state.
Server = source of truth for completed, persisted state.

**Interview question:** "How do you design a feature that keeps working with an unreliable network connection?"

---

## Build Order

- [ ] 1. Init Next.js project with TypeScript + Tailwind (`pnpm create next-app`)
- [ ] 2. Install deps: `recharts next-auth@beta @auth/prisma-adapter prisma`
- [ ] 3. Set up `prisma/schema.prisma` with User, WorkSession, DailyStats + NextAuth models
- [ ] 4. Run `pnpm prisma migrate dev --name init`
- [ ] 5. `src/lib/db.ts` — Prisma singleton
- [ ] 6. `src/lib/auth.ts` — NextAuth with Google provider
- [ ] 7. `src/lib/auth-helpers.ts` — `requireAuth()` helper
- [ ] 8. `src/app/api/auth/[...nextauth]/route.ts`
- [ ] 9. `src/app/(auth)/login/page.tsx` — sign-in page
- [ ] 10. `POST /api/sessions` route with Zod validation + transaction upsert
- [ ] 11. `GET /api/stats` route returning 90 days of DailyStats
- [ ] 12. `PomodoroTimer` client component with localStorage resilience
- [ ] 13. Dashboard page — streak card, total focus time, today's sessions
- [ ] 14. Heatmap component using Recharts + 13×7 grid mapping
- [ ] 15. Deploy to Railway — set env vars in dashboard

---

## Railway Deployment

- Connect repo via GitHub integration → auto-deploy on push to `main`
- Provision a separate Postgres instance for this project
- Set all env vars in Railway dashboard (never commit `.env`)
- Run `pnpm prisma migrate deploy` in the build command

---

## README Checklist

- [ ] What it does (2–3 sentences)
- [ ] Live demo link
- [ ] Screenshot or GIF
- [ ] Local dev setup: clone → `.env` → `pnpm prisma migrate dev` → `pnpm dev`
- [ ] Architecture section: explain Materialized Aggregates + Local-First Design
- [ ] Tech stack table
