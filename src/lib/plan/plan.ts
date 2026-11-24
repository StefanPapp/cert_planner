import { z } from "zod";
import type { CertSummary, PrereqLink } from "../types";

export const PLAN_STORAGE_KEY = "cert-planner.plan.v1";

export const PLAN_STATUSES = ["planned", "in progress", "passed"] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => !Number.isNaN(Date.parse(value)));

const planItemSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,120}$/),
  status: z.enum(PLAN_STATUSES),
  /** YYYY-MM-DD */
  targetDate: isoDate.nullable(),
  /** ISO timestamp */
  addedAt: z.string().refine((value) => !Number.isNaN(Date.parse(value))),
});

const planSchema = z.object({ items: z.array(planItemSchema).max(500) });

export type PlanItem = z.infer<typeof planItemSchema>;
export interface Plan {
  items: PlanItem[];
}

export const EMPTY_PLAN: Plan = { items: [] };

function validate(value: unknown): Plan | null {
  const parsed = planSchema.safeParse(value);
  if (!parsed.success) return null;
  const seen = new Set<string>();
  return {
    items: parsed.data.items.filter((i) => !seen.has(i.slug) && seen.add(i.slug)),
  };
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Reads a stored plan. Anything missing or invalid yields the empty plan. */
export function parsePlan(raw: string | null): Plan {
  if (raw === null) return EMPTY_PLAN;
  return validate(parseJson(raw)) ?? EMPTY_PLAN;
}

/** Reads a plan file chosen by the visitor. */
export function importPlan(fileText: string): { plan: Plan } | { error: string } {
  const plan = validate(parseJson(fileText));
  return plan
    ? { plan }
    : { error: "This file is not a Cert Planner plan export." };
}

export function addToPlan(plan: Plan, slug: string, now: Date): Plan {
  if (plan.items.some((i) => i.slug === slug)) return plan;
  return {
    items: [
      ...plan.items,
      { slug, status: "planned", targetDate: null, addedAt: now.toISOString() },
    ],
  };
}

export function removeFromPlan(plan: Plan, slug: string): Plan {
  return { items: plan.items.filter((i) => i.slug !== slug) };
}

export function updatePlanItem(
  plan: Plan,
  slug: string,
  patch: Partial<Pick<PlanItem, "status" | "targetDate">>
): Plan {
  return {
    items: plan.items.map((i) => (i.slug === slug ? { ...i, ...patch } : i)),
  };
}

/** Length of the longest prerequisite chain below each slug. Cycle-safe. */
function depths(links: PrereqLink[]): (slug: string) => number {
  const requires = new Map<string, string[]>();
  for (const l of links) {
    requires.set(l.to, [...(requires.get(l.to) ?? []), l.from]);
  }
  const memo = new Map<string, number>();
  const visiting = new Set<string>();
  const depth = (slug: string): number => {
    const known = memo.get(slug);
    if (known !== undefined) return known;
    if (visiting.has(slug)) return 0;
    visiting.add(slug);
    const d = Math.max(0, ...(requires.get(slug) ?? []).map((r) => depth(r) + 1));
    visiting.delete(slug);
    memo.set(slug, d);
    return d;
  };
  return depth;
}

/** Target date ascending (undated last), prerequisites first, then as added. */
export function sortPlan(plan: Plan, links: PrereqLink[]): PlanItem[] {
  const depth = depths(links);
  return [...plan.items].sort((a, b) => {
    if (a.targetDate !== b.targetDate) {
      if (a.targetDate === null) return 1;
      if (b.targetDate === null) return -1;
      return a.targetDate < b.targetDate ? -1 : 1;
    }
    return (
      depth(a.slug) - depth(b.slug) ||
      a.addedAt.localeCompare(b.addedAt) ||
      a.slug.localeCompare(b.slug)
    );
  });
}

export interface PlanWarning {
  /** The plan item the warning is about. */
  slug: string;
  /** missing: none of `requires` is in the plan. order: they are scheduled later. */
  kind: "missing" | "order";
  /** The prerequisite, or the alternatives of which one is needed. */
  requires: string[];
}

/** Problems with vendor-required prerequisites. Recommended ones never warn. */
export function planWarnings(plan: Plan, links: PrereqLink[]): PlanWarning[] {
  const bySlug = new Map(plan.items.map((i) => [i.slug, i]));
  const warnings: PlanWarning[] = [];

  for (const item of plan.items) {
    if (item.status === "passed") continue;

    // Each standalone requirement is its own group; alternatives share one.
    const groups = new Map<string, string[]>();
    for (const l of links) {
      if (l.to !== item.slug || l.kind !== "required") continue;
      const key = l.altGroup === null ? `single:${l.from}` : `alt:${l.altGroup}`;
      groups.set(key, [...(groups.get(key) ?? []), l.from]);
    }

    for (const requires of groups.values()) {
      const present = requires.flatMap((slug) => bySlug.get(slug) ?? []);
      if (present.length === 0) {
        warnings.push({ slug: item.slug, kind: "missing", requires });
        continue;
      }
      const inTime = (p: PlanItem) =>
        p.status === "passed" ||
        p.targetDate === null ||
        item.targetDate === null ||
        p.targetDate <= item.targetDate;
      if (!present.some(inTime)) {
        warnings.push({
          slug: item.slug,
          kind: "order",
          requires: present.map((p) => p.slug),
        });
      }
    }
  }
  return warnings;
}

/** List price in USD of everything in the plan that is not passed yet. */
export function planCost(plan: Plan, certs: CertSummary[]): number {
  const price = new Map(certs.map((c) => [c.slug, c.priceUsd]));
  return plan.items
    .filter((i) => i.status !== "passed")
    .reduce((sum, i) => sum + (price.get(i.slug) ?? 0), 0);
}

/** Plan items whose certification is no longer in the catalogue. */
export function unknownSlugs(plan: Plan, certs: CertSummary[]): string[] {
  const known = new Set(certs.map((c) => c.slug));
  return plan.items.filter((i) => !known.has(i.slug)).map((i) => i.slug);
}
