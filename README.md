# Cert Planner

A catalogue of data and AI certifications. Browse them on a map, group them
by vendor or by job role, put together a plan, and find training material for
each certification.

## Features

- **Map** - d3 force layout with one cluster per vendor or per role (switch
  in the sidebar). Colour shows the other dimension, size shows the level.
  Solid arrows are prerequisites the vendor requires; dashed arrows are
  recommended paths.
- **Filters** - by vendor, role (any role of a certification, not only its
  primary one), level, and name or exam code. The view is kept in the URL.
- **Detail** - exam code, level, roles, price, duration, validity, the
  official page, prerequisites, what it leads to, and training material
  grouped by kind.
- **Plan** - add certifications, set a status and a target date. The plan
  warns about missing or late required prerequisites and adds up remaining
  exam fees. It lives in the browser's `localStorage`; export and import move
  it between devices. There are no accounts.
- **Assistant** - a chatbot that answers questions from the catalogue and can
  search the web for more training material. It cannot change the catalogue
  or a plan.

## Getting started

```bash
bun install
cp .env.example .env.local   # optional for the catalogue; needed for the chat
bun dev
```

Open http://localhost:3000. Without `DATABASE_URL` the dev server uses an
in-memory database loaded from the seed. Production requires `DATABASE_URL`.

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | production | Postgres (Neon) connection string, a database of its own |
| `APP_PASSWORD` | production | Shared login password (HTTP Basic auth) |
| `APP_USERNAME` | no | Login user name (default `admin`) |
| `GOOGLE_GENERATIVE_AI_API_KEY` | for the chat | Gemini (used when set) |
| `ANTHROPIC_API_KEY` | for the chat | Claude, used when no Google key is set |
| `AI_PROVIDER` | no | Force `google` or `anthropic` |
| `GEMINI_MODEL` / `ANTHROPIC_MODEL` | no | Model override |
| `FIRECRAWL_API_KEY` | no | Assistant web search |

## Scripts

```bash
bun dev             # dev server
bun run test        # unit tests (vitest, in-memory Postgres via PGlite)
bun run typecheck   # tsc --noEmit
bun lint            # eslint
bun run build       # production build
```

## The catalogue

The catalogue is data in the repository: `src/lib/seed/vendors/*.ts`, one
file per vendor, plus roles in `src/lib/seed/roles.ts` and vendors in
`src/lib/seed/index.ts`. It is the source of truth. On start-up the app
creates its tables and makes them match the seed in one transaction: rows are
upserted by slug and rows the seed no longer contains are deleted.

To add, change or retire a certification, edit the vendor file, run
`bun run test` (the seed is validated: unique slugs, references, no
prerequisite cycles, https links) and deploy.

What is in the catalogue:

- Proctored certifications only; no badges, micro-credentials or
  accreditations.
- Data engineering, analytics, data science, machine learning, generative
  AI, data architecture, running data platforms, and data / AI fundamentals.
  General cloud, security, networking and DevOps certifications are out.
- Only what could be confirmed on the vendor's own site. `lastVerified` is
  the date of that check and `examUrl` the page. Retired exams are removed;
  an exam with an announced end date has status `Retiring`.

Prerequisites:

- `required` - the vendor states it as a condition.
- `recommended` - the vendor recommends it, or it is the next lower level of
  the same track. The second case is an editorial judgment.
- `altGroup` - required prerequisites with the same number are alternatives;
  any one of them is enough.

Vendors change prices and retire exams often. Re-check the vendor files
regularly; entries with status `Retiring` need removal after their date.

## Access

The whole app sits behind one shared HTTP Basic credential (`APP_PASSWORD`),
and state-changing requests must come from the same origin. Opening it to
anonymous visitors would expose the chat endpoint, which costs money per
request; add rate limiting first.

## Deployment

Deploys to Vercel as a standard Next.js app. Set `DATABASE_URL`,
`APP_PASSWORD` and an LLM key in the project's environment variables.
