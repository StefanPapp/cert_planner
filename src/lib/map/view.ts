import { LEVELS } from "../catalogue";
import type { Catalogue, CertSummary, Level, PrereqLink } from "../types";

export type GroupBy = "vendor" | "role";

export interface Filters {
  /** Vendor slugs; empty means all. */
  vendors: string[];
  /** Role slugs; a certification matches when any of its roles is listed. */
  roles: string[];
  levels: Level[];
  /** Free text matched against name and exam code. */
  q: string;
}

export interface View {
  groupBy: GroupBy;
  filters: Filters;
  /** Slug of the certification shown in the detail panel. */
  selected: string | null;
}

export const DEFAULT_VIEW: View = {
  groupBy: "vendor",
  filters: { vendors: [], roles: [], levels: [], q: "" },
  selected: null,
};

const MAX_QUERY_LENGTH = 100;

function listParam<T extends string>(
  params: URLSearchParams,
  key: string,
  allowed: ReadonlySet<string>
): T[] {
  const raw = (params.get(key) ?? "").split(",");
  return Array.from(new Set(raw.filter((v) => allowed.has(v)))) as T[];
}

/** Reads a view from URL parameters. Anything unknown falls back to the default. */
export function parseView(params: URLSearchParams, catalogue: Catalogue): View {
  const selected = params.get("cert");
  return {
    groupBy: params.get("group") === "role" ? "role" : "vendor",
    filters: {
      vendors: listParam(params, "vendor", new Set(catalogue.vendors.map((v) => v.slug))),
      roles: listParam(params, "role", new Set(catalogue.roles.map((r) => r.slug))),
      levels: listParam<Level>(params, "level", new Set(LEVELS)),
      q: (params.get("q") ?? "").slice(0, MAX_QUERY_LENGTH),
    },
    selected:
      selected !== null && catalogue.certifications.some((c) => c.slug === selected)
        ? selected
        : null,
  };
}

/** The query string for a view, without "?"; empty for the default view. */
export function serializeView(view: View): string {
  const params = new URLSearchParams();
  if (view.groupBy !== "vendor") params.set("group", view.groupBy);
  const { vendors, roles, levels, q } = view.filters;
  if (vendors.length > 0) params.set("vendor", vendors.join(","));
  if (roles.length > 0) params.set("role", roles.join(","));
  if (levels.length > 0) params.set("level", levels.join(","));
  if (q) params.set("q", q);
  if (view.selected) params.set("cert", view.selected);
  return params.toString();
}

/** The cluster a certification belongs to. */
export function groupKey(cert: CertSummary, groupBy: GroupBy): string {
  return groupBy === "vendor" ? cert.vendor : cert.primaryRole;
}

/** The dimension that is not used for grouping decides the colour. */
export function colorKey(cert: CertSummary, groupBy: GroupBy): string {
  return groupBy === "vendor" ? cert.primaryRole : cert.vendor;
}

export function matchesFilters(cert: CertSummary, f: Filters): boolean {
  if (f.vendors.length > 0 && !f.vendors.includes(cert.vendor)) return false;
  if (f.roles.length > 0 && !cert.roles.some((r) => f.roles.includes(r))) return false;
  if (f.levels.length > 0 && !f.levels.includes(cert.level)) return false;
  const q = f.q.trim().toLowerCase();
  if (!q) return true;
  return (
    cert.name.toLowerCase().includes(q) ||
    (cert.code?.toLowerCase().includes(q) ?? false)
  );
}

const RADIUS: Record<Level, number> = {
  Foundational: 8,
  Associate: 11,
  Professional: 14,
  Specialty: 14,
};

export function nodeRadius(level: Level): number {
  return RADIUS[level];
}

/**
 * The certification itself, everything it builds on (transitively) and
 * everything that builds on it (transitively).
 */
export function chainOf(slug: string, links: PrereqLink[]): Set<string> {
  const walk = (next: (l: PrereqLink) => [match: string, step: string]) => {
    const seen = new Set([slug]);
    const queue = [slug];
    while (queue.length > 0) {
      const current = queue.pop()!;
      for (const l of links) {
        const [match, step] = next(l);
        if (match === current && !seen.has(step)) {
          seen.add(step);
          queue.push(step);
        }
      }
    }
    return seen;
  };
  return new Set([
    ...walk((l) => [l.to, l.from]),
    ...walk((l) => [l.from, l.to]),
  ]);
}

/** Whether any filter narrows the catalogue. */
export function hasFilters(f: Filters): boolean {
  return f.vendors.length + f.roles.length + f.levels.length > 0 || f.q.trim() !== "";
}

const DIMMED = 0.12;
const SECONDARY = 0.5;

/**
 * Opacity of a node. `inChain` is null when nothing is hovered or selected.
 * A focused chain is on top, but filter matches stay readable next to it, so
 * changing a filter is visible while a certification is selected.
 */
export function nodeOpacity(state: {
  inChain: boolean | null;
  matches: boolean;
  filtered: boolean;
}): number {
  if (state.inChain === null) return state.matches ? 1 : DIMMED;
  if (state.inChain) return 1;
  return state.filtered && state.matches ? SECONDARY : DIMMED;
}
