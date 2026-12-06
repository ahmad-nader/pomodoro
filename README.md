# Wick — Pomodoro + Deep Work Tracker

Wick is a focus timer that keeps score. Run Pomodoro sessions, breaks or an open-ended stopwatch, and every completed focus session is logged to your account. The dashboard shows today's progress against a daily goal, your current streak, total focus time, a task list for the day, and a heatmap of your focus history.

- **Timer modes:** Pomodoro, short break, long break and stopwatch.
- **Keeps running after the tab closes:** a session resumes when you come back, and one that finished while you were away is still recorded.
- **Daily goal:** set your durations and a daily focus target, and see how many sessions that works out to.
- **Stats:** today's progress, your streak and total focus time.
- **Tasks:** a daily task list with estimated vs. completed pomodoros.
- **Focus history:** a calendar heatmap of daily focus time.

---

## Built with

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript (strict) |
| Auth | NextAuth v5 with GitHub OAuth |
| Database | PostgreSQL |
| ORM | Prisma 7 |
| Client data | TanStack Query |
| Validation | Zod |
| Styling | Tailwind CSS v4 |
| Timer | react-timer-hook |
| Heatmap | react-activity-calendar |
| Icons | lucide-react |
| Deployment | Railway |
| Package manager | pnpm |

---

## Running locally

**Prerequisites:** Node 20+, pnpm, a PostgreSQL database, and a [GitHub OAuth app](https://github.com/settings/developers) with the callback URL `http://localhost:3000/api/auth/callback/github`.

```bash
# 1. Clone and install
git clone https://github.com/ahmad-nader/pomodoro.git
cd pomodoro
pnpm install

# 2. Configure environment
cp .env.example .env
# fill in the variables below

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
| `NEXTAUTH_SECRET` | Secret used to sign session cookies (generate one with `openssl rand -base64 32`) |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub OAuth app credentials |
