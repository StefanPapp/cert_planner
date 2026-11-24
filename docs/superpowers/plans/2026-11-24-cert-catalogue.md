# Cert Planner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the Infra Modeller copy into a browsable catalogue of data and AI certifications with vendor / role grouping, a browser-local plan, and curated training links.

**Architecture:** A typed seed in the repository is the source of truth and is upserted into Postgres (PGlite in dev and tests) on startup. Two read-only API routes feed a client page: a d3 force map whose grouping, colours, filters and chain highlighting come from pure functions, a detail panel, and a plan panel backed by `localStorage`. The chat assistant keeps only read tools.

**Tech Stack:** Next.js 16.2 (App Router), React 19, d3 7, Tailwind 4, zod 4, `@neondatabase/serverless`, PGlite, Vitest, Bun, AI SDK 6 (as installed).

**Spec:** `docs/superpowers/specs/2026-11-24-cert-catalogue-design.md`

## Global Constraints

- Never run anything against the original project: `.env.local` is renamed to `.env.local.infra-modeller` and `.vercel/` removed in Task 0, before any `bun dev`.
- Dev and tests use PGlite (`DATABASE_URL` unset). No new runtime dependencies unless a task names one.
- Read the relevant page in `node_modules/next/dist/docs/` before touching route handlers, `proxy.ts` or `searchParams`.
- TDD: failing test first. `NUMERIC(8,2)` for price, `TIMESTAMPTZ` for `last_verified`, no `any`, zod at boundaries.
- Levels: `Foundational`, `Associate`, `Professional`, `Specialty`. Status: `Active`, `Beta`, `Retiring`. Prerequisite kind: `required`, `recommended`. Resource kind: `exam guide`, `learning path`, `course`, `practice exam`, `docs`, `book`.
- Seed entries only when confirmed on the vendor's own site; `examUrl` is that page; all URLs `https`.
- Plan storage key: `cert-planner.plan.v1`.
- Conventional Commits on `feat/cert-catalogue`; never commit on `main`.
- After every task: `bun run test && bun run typecheck && bun lint`.

## Review Focus

1. `localStorage` holds garbage or is unavailable (private mode): the app loads with an empty plan and keeps working. Test in Task 5 (`parsePlan`) and Task 6 (hook falls back).
2. A plan item whose slug left the catalogue: listed as "no longer in the catalogue", removable, ignored by cost and warnings. Test in Task 5.
3. A malformed or foreign JSON file on plan import: rejected with a message, existing plan untouched. Test in Task 5 (`importPlan`).
4. Unknown values in the URL (`?group=foo&level=Bar&cert=nope`): fall back to defaults, never throw. Test in Task 4 (`parseView`).
5. A resource or exam URL that is not `http(s)`: rejected by `validateSeed` and never rendered as a link. Test in Task 2; `safeHref` kept in the detail panel.

---

### Task 0: Isolate the copy and create the repository

**Files:** rename `.env.local` → `.env.local.infra-modeller`; delete `.vercel/`; delete `tsconfig.tsbuildinfo`.

- [ ] Rename and delete as above. Verify: `test ! -e .env.local && test ! -e .vercel`.
- [ ] `git init -b chore/baseline`, `git add -A`, verify `git status --short | rg 'env|vercel'` shows only `.env.example`, commit `chore: import Infra Modeller baseline`.
- [ ] `git branch main && git switch -c feat/cert-catalogue`, then `git branch -D chore/baseline`.
- [ ] `bun install && bun run test` passes (baseline green).
- [ ] Commit the spec and this plan: `docs: add cert catalogue design and plan`.

### Task 1: Schema, types and constants

**Files:**
- Modify: `src/lib/db.ts` (replace `SCHEMA_STATEMENTS`; rename dev global to `__certDevDb`), `src/lib/types.ts` (rewrite)
- Create: `src/lib/catalogue.ts` (replaces `src/lib/component-types.ts`)
- Test: `src/lib/__tests__/schema.test.ts`

**Interfaces — Produces:**

```ts
// catalogue.ts
export const LEVELS = ["Foundational","Associate","Professional","Specialty"] as const;
export const CERT_STATUSES = ["Active","Beta","Retiring"] as const;
export const PREREQ_KINDS = ["required","recommended"] as const;
export const RESOURCE_KINDS = ["exam guide","learning path","course","practice exam","docs","book"] as const;
export const FALLBACK_COLOR = "#64748b";

// types.ts
export type Level; export type CertStatus; export type PrereqKind; export type ResourceKind;
export interface Vendor { slug: string; name: string; color: string; url: string }
export interface Role { slug: string; name: string; color: string; sortOrder: number }
export interface CertSummary { slug: string; name: string; code: string | null; vendor: string; primaryRole: string;
  roles: string[]; level: Level; status: CertStatus; priceUsd: number | null }
/** `from` is the prerequisite, `to` the certification that needs it. */
export interface PrereqLink { from: string; to: string; kind: PrereqKind; altGroup: number | null }
export interface Catalogue { vendors: Vendor[]; roles: Role[]; certifications: CertSummary[]; links: PrereqLink[] }
export interface TrainingResource { title: string; url: string; kind: ResourceKind; provider: string | null; isOfficial: boolean; isFree: boolean }
export interface CertRef { slug: string; name: string; vendor: string; kind: PrereqKind; altGroup: number | null }
export interface CertDetail extends CertSummary { description: string; examUrl: string; durationMinutes: number | null;
  validityMonths: number | null; retirementDate: string | null; lastVerified: string; notes: string | null;
  prerequisites: CertRef[]; leadsTo: CertRef[]; resources: TrainingResource[] }
```

Tables exactly as in the spec's Data model (with `alt_group`), plus `CHECK` constraints on `level`, `status`, `kind` columns and `ON DELETE CASCADE` on every foreign key except `certifications.vendor_id` / `primary_role_id` (also cascade).

- [ ] Test (PGlite via `createTestDb`): the six tables exist; inserting a certification with `level = 'Expert'` is rejected; a prerequisite row with `certification_id = requires_id` is rejected; deleting a certification removes its `certification_roles`, `prerequisites` and `training_resources` rows.
- [ ] Run, see it fail; implement; run, see it pass. Old tests and modules that no longer compile are deleted in Task 8; until then exclude nothing: delete `src/lib/__tests__/mutations.test.ts`, `queries.test.ts`, `src/lib/repo/`, `src/lib/mutations.ts`, `src/lib/seed.ts`, `src/app/api/{components,connections,graph,repos}` and `import-repo-dialog.tsx` now, and stub `page.tsx` and `api/chat/route.ts` to compile (page renders the title only; chat returns 503) so the tree stays green.
- [ ] Commit `feat(db): certification catalogue schema and types`.

### Task 2: Seed format, validation and apply

**Files:**
- Create: `src/lib/seed/types.ts`, `src/lib/seed/validate.ts`, `src/lib/seed/apply.ts`
- Modify: `src/lib/db-test.ts`, `src/lib/db.ts` (call `applySeed(client, SEED)` after `initSchema` in both the dev and the production path)
- Test: `src/lib/seed/__tests__/validate.test.ts`, `apply.test.ts`

**Interfaces — Produces:**

```ts
export interface SeedResource { title: string; url: string; kind: ResourceKind; provider?: string; official?: boolean; free?: boolean }
export interface SeedPrerequisite { requires: string; kind: PrereqKind; altGroup?: number }
export interface SeedCertification { slug: string; name: string; code?: string; vendor: string; level: Level;
  primaryRole: string; roles: string[]; description: string; examUrl: string; priceUsd?: string; // decimal string, e.g. "150.00"
  durationMinutes?: number; validityMonths?: number; status?: CertStatus; retirementDate?: string;
  lastVerified: string; notes?: string; prerequisites?: SeedPrerequisite[]; resources: SeedResource[] }
export interface SeedCatalogue { vendors: Vendor[]; roles: Role[]; certifications: SeedCertification[] }

export function validateSeed(seed: SeedCatalogue): string[];           // human-readable problems, [] when valid
export async function applySeed(db: SqlClient, seed: SeedCatalogue): Promise<void>; // throws if validateSeed is non-empty
```

`createTestDb(seed?: SeedCatalogue)` applies the seed only when one is passed.

- [ ] `validate.test.ts`, one case each returning a problem naming the slug: duplicate cert slug; unknown vendor; unknown role; `primaryRole` not in `roles`; prerequisite to unknown slug; self-prerequisite; cycle `a→b→a`; `http://` or `javascript:` in `examUrl` or a resource URL; `alt_group` with a single row or with a `recommended` row; `priceUsd` not matching `/^\d+\.\d{2}$/`; `status: "Retiring"` without `retirementDate`; empty `resources`. A valid three-cert fixture returns `[]`.
- [ ] `apply.test.ts`: applying the fixture yields the expected row counts; applying twice changes nothing (same ids); applying a seed with one cert removed and one renamed deletes the first and updates the second in place; an invalid seed throws and leaves the tables unchanged.
- [ ] Implement: `validateSeed` pure; `applySeed` in one transaction, upsert vendors / roles / certifications by slug (`ON CONFLICT (slug) DO UPDATE`), delete rows whose slug is absent, then replace `certification_roles`, `prerequisites`, `training_resources` wholesale.
- [ ] Commit `feat(seed): seed format, validation and idempotent apply`.

### Task 3: The catalogue seed

**Files:**
- Create: `src/lib/seed/roles.ts`, `src/lib/seed/vendors/{aws,azure,gcp,databricks,snowflake,others}.ts`, `src/lib/seed/index.ts` (`export const SEED: SeedCatalogue`)
- Test: `src/lib/seed/__tests__/seed.test.ts`

- [ ] Test: `validateSeed(SEED)` is `[]`; every one of AWS, Azure, Google Cloud, Databricks, Snowflake has at least 3 certifications; every certification has a resource of kind `exam guide` or `learning path` with `official: true`; every role has at least one certification.
- [ ] Research each vendor on its own certification pages (one research pass per vendor, run in parallel). For each certification record name, exam code, level, price, duration, validity, retirement notice, stated or recommended prerequisites, official exam guide, learning path and practice exam URLs. Apply the spec's Inclusion rules and Prerequisite rules. Leave out anything that cannot be confirmed; list those in the task report.
- [ ] Write the seed files; `lastVerified` is the date of the check.
- [ ] Run the test; commit `feat(seed): data and AI certification catalogue`.

### Task 4: Queries, API and view logic

**Files:**
- Modify: `src/lib/queries.ts` (rewrite)
- Create: `src/app/api/catalogue/route.ts`, `src/app/api/certifications/[slug]/route.ts`, `src/lib/map/view.ts`
- Test: `src/lib/__tests__/queries.test.ts`, `src/lib/map/__tests__/view.test.ts`

**Interfaces — Produces:**

```ts
// queries.ts
export async function getCatalogue(db: SqlClient): Promise<Catalogue>;
export async function getCertificationBySlug(db: SqlClient, slug: string): Promise<CertDetail | null>;
export interface CertSearch { vendor?: string; role?: string; level?: Level; text?: string }
export async function searchCertifications(db: SqlClient, q: CertSearch): Promise<CertSummary[]>;

// map/view.ts
export type GroupBy = "vendor" | "role";
export interface Filters { vendors: string[]; roles: string[]; levels: Level[]; q: string }
export interface View { groupBy: GroupBy; filters: Filters; selected: string | null }
export const DEFAULT_VIEW: View;                       // vendor, no filters, nothing selected
export function parseView(params: URLSearchParams, catalogue: Catalogue): View;
export function serializeView(view: View): string;     // "" for DEFAULT_VIEW
export function groupKey(cert: CertSummary, groupBy: GroupBy): string;
export function colorKey(cert: CertSummary, groupBy: GroupBy): string;   // the other dimension
export function matchesFilters(cert: CertSummary, f: Filters): boolean;  // role matches any of cert.roles; q matches name or code, case-insensitive
export function nodeRadius(level: Level): number;      // 8, 11, 14, 14
export function chainOf(slug: string, links: PrereqLink[]): Set<string>; // slug, all transitive prerequisites and all transitive dependants
```

- [ ] `queries.test.ts` against the Task 2 fixture: `getCatalogue` returns roles sorted by `sortOrder`, `priceUsd` as a number or `null`, `roles` containing the primary role, links with `from` = prerequisite; `getCertificationBySlug` returns prerequisites and `leadsTo`, resources ordered official first then by kind order of `RESOURCE_KINDS`, `null` for an unknown slug; `searchCertifications` filters by each field and by text on name, code and description.
- [ ] `view.test.ts`: round trip `parseView(new URLSearchParams(serializeView(v)))` equals `v`; `?group=foo&level=Bar&vendor=nope&cert=nope` parses to `DEFAULT_VIEW` (Review Focus 4); `matchesFilters` with a secondary role; `chainOf` on `a→b→c` from `b` is `{a,b,c}` and terminates on a cyclic input.
- [ ] Implement; routes return JSON, 404 for an unknown slug, slug validated with `z.string().regex(/^[a-z0-9-]+$/)`.
- [ ] Commit `feat(api): catalogue queries, routes and view logic`.

### Task 5: Plan logic

**Files:**
- Create: `src/lib/plan/plan.ts`
- Test: `src/lib/plan/__tests__/plan.test.ts`

**Interfaces — Produces:**

```ts
export const PLAN_STORAGE_KEY = "cert-planner.plan.v1";
export const PLAN_STATUSES = ["planned","in progress","passed"] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];
export interface PlanItem { slug: string; status: PlanStatus; targetDate: string | null; addedAt: string }
export interface Plan { items: PlanItem[] }
export const EMPTY_PLAN: Plan;
export function parsePlan(raw: string | null): Plan;                    // anything invalid -> EMPTY_PLAN
export function importPlan(fileText: string): { plan: Plan } | { error: string };
export function addToPlan(plan: Plan, slug: string, now: Date): Plan;   // no-op if present
export function removeFromPlan(plan: Plan, slug: string): Plan;
export function updatePlanItem(plan: Plan, slug: string, patch: Partial<Pick<PlanItem,"status"|"targetDate">>): Plan;
export function sortPlan(plan: Plan, links: PrereqLink[]): PlanItem[];  // target date asc (undated last), then prerequisites before dependants, then addedAt
export interface PlanWarning { slug: string; kind: "missing" | "order"; requires: string[] }
export function planWarnings(plan: Plan, links: PrereqLink[]): PlanWarning[];
export function planCost(plan: Plan, certs: CertSummary[]): number;     // sum priceUsd of known, not-passed items
export function unknownSlugs(plan: Plan, certs: CertSummary[]): string[];
```

- [ ] Tests: `parsePlan` on `null`, `"{"`, `"[]"`, wrong status, duplicate slugs (first kept) → valid plan or `EMPTY_PLAN` (Review Focus 1); `importPlan` on non-JSON and on a foreign object returns `{ error }` (Review Focus 3); `sortPlan` orders per the rule; `planWarnings`: `missing` when a `required` prerequisite is neither in the plan nor passed, none for `recommended`, none when one member of an `alt_group` is present, `order` when the prerequisite's target date is later than the dependant's and it is not passed; `planCost` ignores passed, unpriced and unknown items; `unknownSlugs` (Review Focus 2).
- [ ] Implement with zod schemas; all functions pure and non-mutating.
- [ ] Commit `feat(plan): plan model, ordering and warnings`.

### Task 6: Map, panels and page

**Files:**
- Create: `src/components/cert-map.tsx` (from `infra-graph.tsx`, then delete it), `src/components/map-controls.tsx`, `src/components/plan-panel.tsx`, `src/lib/plan/use-plan.ts`, `src/lib/api-client.ts`
- Modify: `src/components/detail-panel.tsx` (rewrite), `src/components/faq-modal.tsx` (new copy), `src/app/page.tsx`, `src/app/layout.tsx` (title "Cert Planner")
- Test: `src/lib/plan/__tests__/use-plan.test.ts` (storage wrapper only)

**Interfaces — Consumes:** everything from Tasks 1, 4, 5.
**Produces:**

```ts
// api-client.ts — zod-parsed, returns null on failure
export async function fetchCatalogue(): Promise<Catalogue | null>;
export async function fetchCertification(slug: string): Promise<CertDetail | null>;
// use-plan.ts
export function loadPlan(storage: Pick<Storage,"getItem"> | undefined): Plan;      // undefined or throwing storage -> EMPTY_PLAN
export function savePlan(storage: Pick<Storage,"setItem"> | undefined, plan: Plan): void; // swallows quota / access errors
export function usePlan(): { plan: Plan; add(slug: string): void; remove(slug: string): void;
  update(slug: string, patch: ...): void; replace(plan: Plan): void };
// cert-map.tsx
export function CertMap(props: { catalogue: Catalogue | null; view: View; plan: Plan; onSelect(slug: string | null): void }): JSX.Element;
```

- [ ] `use-plan.test.ts`: `loadPlan(undefined)` and a `getItem` that throws both give `EMPTY_PLAN`; `savePlan` with a throwing `setItem` does not throw.
- [ ] `CertMap`: keep the existing simulation, zoom, drag, position memory and fit-to-view. Change: anchors per `groupKey` laid out on an ellipse ordered by vendor name / role `sortOrder`; on `view.groupBy` change re-target `forceX` / `forceY` and reheat (`alpha(0.6)`) without rebuilding nodes; cluster label above each group and a faint convex-hull outline (`d3.polygonHull`, padded; a circle for groups under 3 nodes) updated on tick; radius from `nodeRadius`; stroke and centre dot from `colorKey` (vendor or role colour); dashed border for `Retiring`, dotted for `Beta`; arrows from `link.from` to `link.to`, solid for `required`, dashed for `recommended`; plan ring (outline for planned / in progress, filled for passed); nodes not matching `matchesFilters` dim to 0.12; hover / selection highlight uses `chainOf`.
- [ ] `MapControls`: group toggle, vendor / role / level multi-select chips, search box, legend for the colour dimension plus the arrow and ring key.
- [ ] `page.tsx`: view state read from and written to the URL with `parseView` / `serializeView` (`history.replaceState`), loading and error states as today, header "Cert Planner" with counts, `My plan (n)` button.
- [ ] `DetailPanel` per the spec's Detail panel section; links only through `safeHref`; prerequisites labelled "required", "one of", or "recommended path".
- [ ] `PlanPanel`: `sortPlan` list with status select and date input per item, warnings from `planWarnings` with certification names, `planCost` total, unknown slugs with a remove button, export (download `cert-plan.json`) and import (`importPlan`, error shown inline).
- [ ] `bun run test && bun run typecheck && bun lint && bun run build`.
- [ ] Browser check with `bun dev`: both groupings animate, filters dim, detail opens, add to plan → ring appears, reload keeps the plan, export then import round-trips, `?group=foo` loads the default view, no console errors.
- [ ] Commit `feat(ui): certification map, detail and plan panels`.

### Task 7: Read-only assistant

**Files:**
- Create: `src/lib/assistant.ts`
- Modify: `src/app/api/chat/route.ts`, `src/components/chat-popover.tsx` (copy and prop rename; it no longer triggers a refresh)
- Test: `src/lib/__tests__/assistant.test.ts`

**Interfaces — Produces:**

```ts
export const ASSISTANT_PROMPT: string;
export async function describeCatalogue(db: SqlClient): Promise<string>;  // one line per cert: "slug | name | vendor | level | roles"
```

- [ ] Test: `describeCatalogue` on the fixture has one line per certification and contains every slug; the route module's tool set (exported as `buildTools(db)`) has exactly the keys `search_certifications`, `get_certification`, `web_search`.
- [ ] Implement: tools call `searchCertifications`, `getCertificationBySlug`, `webSearch`; the prompt states the catalogue block is data, that the assistant cannot change the catalogue or the visitor's plan, and that training links come from `get_certification` first.
- [ ] Commit `feat(ai): read-only catalogue assistant`.

### Task 8: Rename, docs and final verification

**Files:** `package.json` (`"name": "cert-planner"`), `src/proxy.ts` (realm `Cert Planner`), `README.md` (rewrite), `.env.example` (drop `GITHUB_TOKEN` and the repository-import wording), `public/*.svg` unused defaults removed, `src/lib/component-types.ts` deleted, dependencies no longer imported removed.

- [ ] `rg -i "infra|component_owners|repo_url|GITHUB_TOKEN" src README.md .env.example` returns nothing.
- [ ] `bun run test && bun run typecheck && bun lint && bun run build` all green.
- [ ] Repeat the Task 6 browser check on the production build (`bun run build && bun start` with `APP_PASSWORD` unset is refused by design; set a throwaway `APP_PASSWORD` in the shell).
- [ ] Commit `chore: rename to Cert Planner and update docs`.
