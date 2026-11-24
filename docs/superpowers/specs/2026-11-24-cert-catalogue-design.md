# Cert Planner: data and AI certification catalogue

Status: Proposed, 2026-11-24

## Intent

Repurpose this copy of Infra Modeller into a catalogue of data and AI
certifications. A visitor can browse the certifications on a map, group them
by technology vendor or by job role, put together a personal plan, and find
training material for each certification.

Decided by the owner: it is a catalogue (not a personal tracker with
accounts); visitors browse, plan and look for training material; grouping by
vendor and by role.

## Goals

- Every data / AI certification of the covered vendors is on the map with
  enough facts to decide whether to take it: vendor, level, roles, exam code,
  price, duration, validity, official exam page.
- One click switches the grouping between vendor and role; the same nodes
  move, nothing reloads.
- Prerequisite and recommended-before relations are visible as arrows.
- A visitor builds a plan (which certs, in what state, by when) without
  signing up.
- Each certification lists curated training material.

## Non-goals

- User accounts, plans that sync between devices, sharing a plan by link.
- Editing the catalogue in the app. The catalogue is maintained in the seed
  file in the repository.
- Certifications outside data and AI (general cloud architect, security,
  networking, DevOps), even from covered vendors.
- Provisioning the production database and Vercel project, and deploying.
  That is a separate step on request.
- Price localisation; prices are USD list prices.

## Anti-goals

- Showing a certification that is retired or that could not be confirmed on
  the vendor's own site. A catalogue with stale entries is worse than a
  smaller one.
- Touching the original Infra Modeller database or Vercel project (see
  Constraints).

## Constraints

- `.env.local` and `.vercel/` in this copy belong to the original Infra
  Modeller project: `DATABASE_URL` points at its Neon database and
  `.vercel/project.json` links its Vercel project. Nothing may run against
  either. Before the first `bun dev`, `.env.local` is renamed to
  `.env.local.infra-modeller` (it stays git-ignored) and `.vercel/` is
  removed. Development and tests run on the in-memory PGlite database the
  project already supports when `DATABASE_URL` is unset.
- The copy has no `.git`. Work starts with `git init`, the copied code as the
  baseline commit, then a feature branch `feat/cert-catalogue`.
- Stack stays as it is: Next.js 16.2 App Router, React 19, d3 7, Tailwind 4,
  `@neondatabase/serverless` in production, PGlite in dev and tests, Vitest,
  Bun. Read `node_modules/next/dist/docs/` before changing Next-specific code
  (AGENTS.md).
- House rules: TDD, typed fetch (no `any`), zod at boundaries, `NUMERIC` for
  money, `TIMESTAMPTZ` for timestamps.

## Approaches

**Where a plan lives**

| Option | Trade-off |
|---|---|
| Browser `localStorage` (**chosen**) | No accounts, each visitor has their own plan; does not sync between devices |
| One shared plan in the database | Syncs, but a single plan for everyone |
| User accounts | Per-user synced plans; needs an auth provider, about twice the work |

Chosen by the owner (1a). Accounts can be layered on later because the plan
references certifications by stable slug.

**Visualisation**

| Option | Trade-off |
|---|---|
| Rework the d3 graph into labelled clusters with a grouping toggle (**chosen**) | Keeps the map and shows prerequisite paths; labels get dense around 100 nodes, mitigated by filters and zoom |
| Card board (columns per group, cards by level) | Easier to scan; loses the map and cross-group prerequisite arrows |

Chosen by the owner (2a).

**Training material**

| Option | Trade-off |
|---|---|
| Curated links stored per certification (**chosen**) | Reliable and instant; needs upkeep in the seed file |
| Live web search by the assistant only | Always fresh; needs a Firecrawl key, variable quality |

Chosen by the owner (3a).

## Design

### Data model

Replaces `components`, `connections`, `component_owners` and `undo_log`.

```
vendors              id, slug UNIQUE, name, color, url
roles                id, slug UNIQUE, name, color, sort_order
certifications       id, slug UNIQUE, vendor_id -> vendors, primary_role_id -> roles,
                     name, code, level, description,
                     exam_url, price_usd NUMERIC(8,2), duration_minutes,
                     validity_months, status, retirement_date DATE,
                     last_verified TIMESTAMPTZ, notes
certification_roles  certification_id, role_id, PRIMARY KEY (both)
prerequisites        certification_id, requires_id, kind, alt_group INTEGER,
                     PRIMARY KEY (certification_id, requires_id),
                     CHECK (certification_id <> requires_id)
training_resources   id, certification_id, title, url, kind, provider,
                     is_official BOOLEAN, is_free BOOLEAN,
                     UNIQUE (certification_id, url)
```

- `level`: `Foundational`, `Associate`, `Professional`, `Specialty`.
- `status`: `Active`, `Beta`, `Retiring` (with `retirement_date`). Retired
  certifications are not stored.
- `prerequisites.kind`: `required` or `recommended` (see Prerequisite rules).
- `prerequisites.alt_group`: NULL means the row stands alone. Rows of one
  certification that share an `alt_group` number are alternatives: any one of
  them satisfies the requirement.
- `training_resources.kind`: `exam guide`, `learning path`, `course`,
  `practice exam`, `docs`, `book`.
- A certification has exactly one vendor, one primary role, and any number of
  roles. `certification_roles` always contains the primary role.
- Foreign keys cascade on delete. Nullable: `code`, `price_usd`,
  `duration_minutes`, `validity_months`, `retirement_date`, `notes`.

Roles (builder's call, starting point): Data Engineering, Data Analytics,
Data Science, ML Engineering, AI / GenAI Engineering, Data Architecture,
Database Administration, Data & AI Fundamentals.

### Prerequisite rules (builder's call)

- `required`: the vendor states that holding the other certification is a
  condition for taking the exam or being awarded the certification.
- `recommended`: the vendor recommends the other certification first, or it
  is the next lower level of the same vendor track (for example Associate
  before Professional of the same name). This second case is editorial, not
  a vendor statement; the map legend and the detail panel label these arrows
  "recommended path", and plan warnings never fire for them.
- "Any one of" requirements use `alt_group`. On the map they are drawn as
  required arrows; the plan warning fires only when none of the alternatives
  is in the plan or passed.
- A required prerequisite that is outside the catalogue's scope gets no row;
  it is described in `notes` and shown in the detail panel.
- Most vendors state few hard prerequisites, so most arrows will be
  `recommended`. The layout must also look right for nodes without links.

### Inclusion rules (builder's call)

- Proctored certifications only. Badges, micro-credentials, accreditations
  and course-completion certificates are out.
- AI-branded infrastructure, operations and networking certifications are
  out (non-goal: networking and DevOps). Certifications on building or using
  models are in.
- Database certifications are in when they are about operating a data
  platform (role Database Administration). Application-developer
  certifications for a database are out.

### Seed and catalogue upkeep (builder's call)

- The catalogue lives in `src/lib/seed/` as typed data, one file per vendor.
- The seed is the source of truth. On startup it is applied idempotently
  (upsert by slug, in one transaction; rows that are no longer in the seed
  are deleted), so a deploy with a changed seed updates the database.
- Vendors covered: AWS, Microsoft Azure, Google Cloud, Databricks, Snowflake,
  plus dbt Labs, Confluent, NVIDIA, MongoDB and Tableau where they have
  current data / AI certifications.
- Every entry is checked against the vendor's own certification page while
  building the seed. `exam_url` points at that page and `last_verified` is
  the date of the check. An entry that cannot be confirmed is left out. The
  expected size is 50 to 90 certifications; the number follows from what
  verifies, not from a target.
- Each certification gets at least the official exam guide and the vendor's
  official learning path as training resources, plus an official practice
  exam where one exists. Third-party courses only where they are widely
  established.
- Seed integrity is unit-tested: unique slugs, every reference resolves, no
  prerequisite cycles, all URLs are `https`, primary role is in the role
  list, every `alt_group` has at least two rows of kind `required`.

### API

Read-only, zod-validated responses, typed client helpers:

- `GET /api/catalogue`: vendors, roles, all certifications with the fields
  the map and filters need (including role slugs), and prerequisite links.
- `GET /api/certifications/[slug]`: full detail with training resources,
  prerequisites and "leads to".

Removed: `/api/components`, `/api/connections`, `/api/graph`,
`/api/repos/import`.

### Map

The d3 force graph is kept and reworked (`infra-graph.tsx` becomes
`cert-map.tsx`):

- A `Group by: Vendor | Role` toggle. Each group has an anchor; nodes are
  pulled to the anchor of their vendor, or of their primary role. Switching
  re-targets the forces and the nodes animate to the new clusters.
- Each cluster has a label and a faint outline around its members.
- Node colour encodes the other dimension (grouped by vendor: role colour;
  grouped by role: vendor colour). The legend follows the toggle.
- Node size encodes level (Foundational smallest, Professional and Specialty
  largest).
- Arrows run from a prerequisite to the certification that needs it: solid
  for `required`, dashed for `recommended`.
- `Retiring` nodes have a dashed border; `Beta` a dotted one.
- Certifications in the visitor's plan carry a ring: outline for planned and
  in progress, filled for passed.
- Filters: vendor, role (matches any role, not only the primary), level, and
  a name / code search. Non-matching nodes dim; they do not disappear, so the
  layout stays put.
- Hover and selection highlight the prerequisite chain in both directions.
- Grouping, filters and the selected certification live in the URL, so a
  view can be bookmarked.
- Layout maths that can be separated from d3 rendering (anchors, node radius,
  colour selection, filter matching, chain traversal) lives in pure functions
  with unit tests.

### Detail panel

For the selected certification: name, vendor, level, exam code, roles,
status (with retirement date), price, duration, validity, description, link
to the official page, "last verified" date, prerequisites and "leads to"
(both clickable), training resources grouped by kind with `official` and
`free` badges, and an `Add to plan` control that becomes the plan status
selector once added.

### Plan

- Stored in `localStorage` under `cert-planner.plan.v1` as
  `{ items: [{ slug, status, targetDate, addedAt }] }`, validated with zod on
  read; unknown slugs (removed from the catalogue) are shown as "no longer in
  the catalogue" and can be dropped.
- `status`: `planned`, `in progress`, `passed`. `targetDate` is optional.
- A `My plan (n)` panel lists the items ordered by target date, then by
  prerequisite order. It shows the total list price of what is not yet
  passed, and warns when a `required` prerequisite is neither in the plan nor
  passed, or is scheduled later than the certification that needs it.
- Export and import as a JSON file, as the stand-in for sync.
- Plan logic (ordering, warnings, cost, parsing) is pure and unit-tested; the
  storage access is a thin hook around it.

### Assistant (builder's call)

The chat stays, as a read-only advisor. All tools that modify data, the
repository import tool and undo are removed. Tools: `search_certifications`
(by vendor, role, level, text), `get_certification` (detail with training
resources), and the existing `web_search` when `FIRECRAWL_API_KEY` is set.
The system prompt carries a compact list of the catalogue as data, as today.
The assistant cannot change a visitor's plan.

### Access (builder's call)

The existing HTTP Basic gate (`APP_PASSWORD`) and same-origin write check
stay as they are, so the LLM endpoint is not open to the internet by
default. Opening the catalogue to anonymous visitors is a later decision; it
would need rate limiting on `/api/chat`.

### Removed

`src/lib/repo/*`, `import-repo-dialog.tsx`, owners, `undo_log`, all
mutations, `GITHUB_TOKEN`. `faq-modal.tsx` is rewritten for the new app.
Package name, page title, auth realm, README and `.env.example` are renamed
to Cert Planner.

## Left to the builder

- Exact role list and colours, vendor colours, cluster outline shape.
- Component split, file names, URL-state mechanism.
- Which third-party training resources qualify as widely established.
- Whether the seed is applied on every cold start or guarded by a content
  hash.

## Verification

`bun run test`, `bun run typecheck`, `bun lint`, `bun run build` all green,
and a browser check of the running app: both groupings, filters, detail
panel, plan add / status / export / import / reload persistence.

The assistant is covered by unit tests on its tools and prompt builder only.
This copy contains no LLM key, so the chat is not exercised against a live
model unless the owner adds `GOOGLE_GENERATIVE_AI_API_KEY` or
`ANTHROPIC_API_KEY` to a new `.env.local`.
