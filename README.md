# Wick — Pomodoro + Deep Work Tracker

Wick is a focus timer that keeps score. Run Pomodoro sessions, breaks or an open-ended stopwatch, and every completed focus session is logged to your account. The dashboard shows today's progress against a daily goal, your current streak, total focus time, a task list for the day, and a heatmap of your focus history.

---

## Features

- **Timer modes** — Pomodoro, short break, long break and stopwatch, each with its own accent color. Skip to the next phase, or finish a stopwatch session to save it.
- **Survives a closed tab** — an in-progress session resumes after a reload; one that finished while the tab was closed is recorded on the next visit.
- **Daily plan** — set your durations and a daily focus goal; Wick works out how many sessions that is, breaks included.
- **Stats** — today's sessions vs. plan, current streak with a 7-day strip, and total focus time over the last 90 days.
- **Tasks** — a per-day task list with estimated vs. completed pomodoros. Changes appear instantly and roll back if the server rejects them.
- **Focus history** — a calendar heatmap of daily focus time with per-day tooltips.

---

## Local development

**Prerequisites:** Node 20+, pnpm, a PostgreSQL database, and a [GitHub OAuth app](https://github.com/settings/developers) with the callback URL `http://localhost:3000/api/auth/callback/github`.

```bash
# 1. Clone and install
git clone https://github.com/ahmad-nader/pomodoro.git
cd pomodoro
pnpm install

# 2. Configure environment
cp .env.example .env
# fill in DATABASE_URL, NEXTAUTH_SECRET (openssl rand -base64 32),
# GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET

# 3. Apply migrations
pnpm prisma migrate dev

# 4. Run
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with GitHub.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `NEXTAUTH_URL` | Base URL of the app (`http://localhost:3000` locally) |
| `NEXTAUTH_SECRET` | Secret used to sign session cookies |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub OAuth app credentials |

Use a separate GitHub OAuth app for local development and production, since each app has a single callback URL.

**Deployment:** Railway auto-deploys `main`. [railway.toml](railway.toml) builds with `pnpm prisma generate && pnpm build` and runs `pnpm prisma migrate deploy` before starting.

---

## Architecture

### Materialized aggregates

**Problem:** "Focus time today", the streak and the heatmap all summarize the user's session history. Computing them by scanning every `WorkSession` row on each dashboard load gets slower as history grows.

**Implementation:** `DailyStats` is a pre-computed summary table with one row per user per day and a unique constraint on `(userId, date)`. When a session is recorded, [`POST /api/sessions`](src/app/api/sessions/route.ts) inserts the `WorkSession` row and upserts that day's `DailyStats` row **in the same transaction**:

```sql
INSERT INTO "DailyStats" (..., "totalSeconds", "sessionCount", ...)
VALUES (..., $duration, 1, ...)
ON CONFLICT ("userId", "date") DO UPDATE SET
  "totalSeconds" = "DailyStats"."totalSeconds" + EXCLUDED."totalSeconds",
  "sessionCount" = "DailyStats"."sessionCount" + 1
```

The dashboard ([dashboard-data.ts](src/lib/dashboard-data.ts)) reads at most 90 `DailyStats` rows per user, however long their history is. Because the insert and the upsert share a transaction, the summary can never drift from the raw sessions. The upsert increments in the database, so two sessions finishing at once can't overwrite each other's totals.

**Tradeoff:** writes do a little more work so that reads stay cheap. This suits a dashboard that's read far more often than sessions are written. View counts and follower counts work the same way.

### Local-first timer state

**Problem:** a timer that resets when you close the tab is unusable, and the network can't be relied on at the moment a session ends.

**Implementation:** the timer runs entirely in the browser (via `react-timer-hook`). When a session starts, `{ startedAt, durationSeconds, label, isFocus, isStopwatch }` is written to `localStorage` immediately. On every page load, [PomodoroTimer](src/components/timer/PomodoroTimer.tsx) checks for a stored session:

- **Deadline still ahead:** resume the countdown from the correct position.
- **Deadline already passed:** the session finished while the tab was closed. Record it silently and clear storage.
- **Stopwatch:** resume counting from the original `startedAt`.

**Principle:** the client owns in-progress state; the server owns completed, persisted state. The handoff happens only when a session finishes.

### Optimistic UI with rollback

Task changes (add, check off, adjust pomodoro counts, delete) go through TanStack Query mutations in [use-tasks.ts](src/hooks/use-tasks.ts):

1. Snapshot the cached task list and apply the change locally. New tasks get a temporary `temp-` id.
2. Send the request in the background.
3. **On success:** swap the temporary id for the server's id.
4. **On failure:** restore the snapshot and show an inline message.

Controls on a task are disabled while it still has a temporary id, so nothing is sent with an id the server doesn't know yet.

### Derived daily plan

The user sets durations and a daily focus goal. [`calculateDailyPlan`](src/lib/plan.ts) simulates the day, alternating sessions with short breaks and a long break after every 4th session, to work out how many sessions fit the goal. The plan is computed from settings on each request rather than stored, so it's always consistent with the current settings.

### Rendering and data flow

- The dashboard is a React Server Component. It checks the session server-side and loads settings, stats and tasks in parallel with `Promise.all`.
- Interactive pieces (timer, tasks, settings dialog, stats actions) are client components.
- Client data access goes through TanStack Query hooks in [src/hooks/](src/hooks/).
- Mutations that change server-rendered data (recording a session, saving settings, resetting the day) call `router.refresh()` to re-render the page with fresh aggregates.
- Every API route validates its input with Zod before touching the database, and scopes queries to the signed-in user.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript (strict) |
| Auth | NextAuth v5 with GitHub OAuth, database sessions via the Prisma adapter |
| Database | PostgreSQL on Railway |
| ORM | Prisma 7 (`@prisma/adapter-pg`), migrations only |
| Client data | TanStack Query |
| Validation | Zod |
| Styling | Tailwind CSS v4, Geist font |
| Timer | react-timer-hook |
| Heatmap | react-activity-calendar |
| Icons | lucide-react |
| Deployment | Railway |
| Package manager | pnpm |
