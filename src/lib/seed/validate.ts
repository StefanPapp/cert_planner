import {
  CERT_STATUSES,
  LEVELS,
  PREREQ_KINDS,
  RESOURCE_KINDS,
} from "../catalogue";
import type { SeedCatalogue, SeedCertification } from "./types";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** Fits NUMERIC(8,2). */
const PRICE = /^\d{1,6}\.\d{2}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isHttps(url: string): boolean {
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

/** A real calendar date: "2026-02-31" parses in JS but Postgres rejects it. */
function isDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function duplicates(values: string[]): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const v of values) (seen.has(v) ? dup : seen).add(v);
  return [...dup];
}

/** First prerequisite cycle found, as a list of slugs, or null. */
function findCycle(certs: SeedCertification[]): string[] | null {
  const requires = new Map(
    certs.map((c) => [c.slug, (c.prerequisites ?? []).map((p) => p.requires)])
  );
  const done = new Set<string>();
  const stack: string[] = [];

  const visit = (slug: string): string[] | null => {
    if (done.has(slug)) return null;
    const at = stack.indexOf(slug);
    if (at >= 0) return [...stack.slice(at), slug];
    stack.push(slug);
    for (const next of requires.get(slug) ?? []) {
      if (next === slug) continue; // reported separately
      const cycle = visit(next);
      if (cycle) return cycle;
    }
    stack.pop();
    done.add(slug);
    return null;
  };

  for (const c of certs) {
    const cycle = visit(c.slug);
    if (cycle) return cycle;
  }
  return null;
}

/** Checks a seed for internal consistency. Returns one message per problem. */
export function validateSeed(seed: SeedCatalogue): string[] {
  const problems: string[] = [];

  for (const slug of duplicates(seed.vendors.map((v) => v.slug))) {
    problems.push(`vendor "${slug}": duplicate slug`);
  }
  for (const slug of duplicates(seed.roles.map((r) => r.slug))) {
    problems.push(`role "${slug}": duplicate slug`);
  }
  for (const v of seed.vendors) {
    if (!isHttps(v.url)) problems.push(`vendor "${v.slug}": url must be an https URL`);
  }

  const vendors = new Set(seed.vendors.map((v) => v.slug));
  const roles = new Set(seed.roles.map((r) => r.slug));
  const slugs = new Set(seed.certifications.map((c) => c.slug));

  for (const slug of duplicates(seed.certifications.map((c) => c.slug))) {
    problems.push(`certification "${slug}": duplicate slug`);
  }

  for (const c of seed.certifications) {
    const report = (message: string) =>
      problems.push(`certification "${c.slug}": ${message}`);

    if (!SLUG.test(c.slug)) report("slug must be lowercase letters, digits and hyphens");
    if (!c.name.trim()) report("name is empty");
    if (!c.description.trim()) report("description is empty");
    if (!vendors.has(c.vendor)) report(`unknown vendor "${c.vendor}"`);
    if (!(LEVELS as readonly string[]).includes(c.level)) {
      report(`unknown level "${c.level}"`);
    }
    if (c.status && !(CERT_STATUSES as readonly string[]).includes(c.status)) {
      report(`unknown status "${c.status}"`);
    }
    for (const role of c.roles) {
      if (!roles.has(role)) report(`unknown role "${role}"`);
    }
    if (!c.roles.includes(c.primaryRole)) {
      report(`primary role "${c.primaryRole}" is not in roles`);
    }
    if (duplicates(c.roles).length > 0) report("a role is listed twice");
    if (!isHttps(c.examUrl)) report("examUrl must be an https URL");
    if (c.priceUsd !== undefined && !PRICE.test(c.priceUsd)) {
      report(`priceUsd "${c.priceUsd}" must look like "150.00"`);
    }
    for (const [field, value] of [
      ["durationMinutes", c.durationMinutes],
      ["validityMonths", c.validityMonths],
    ] as const) {
      if (value !== undefined && !(Number.isInteger(value) && value > 0)) {
        report(`${field} must be a positive integer`);
      }
    }
    if (!isDate(c.lastVerified)) report("lastVerified must be a YYYY-MM-DD date");
    if (c.status === "Retiring" && !c.retirementDate) {
      report('status "Retiring" needs a retirementDate');
    }
    if (c.retirementDate !== undefined && !isDate(c.retirementDate)) {
      report("retirementDate must be a YYYY-MM-DD date");
    }
    if (c.retirementDate !== undefined && c.status !== "Retiring") {
      report('a retirementDate needs status "Retiring"');
    }

    const prerequisites = c.prerequisites ?? [];
    for (const p of prerequisites) {
      if (p.requires === c.slug) report("lists itself as a prerequisite");
      else if (!slugs.has(p.requires)) {
        report(`prerequisite "${p.requires}" is not in the catalogue`);
      }
      if (!(PREREQ_KINDS as readonly string[]).includes(p.kind)) {
        report(`prerequisite "${p.requires}" has unknown kind "${p.kind}"`);
      }
    }
    for (const slug of duplicates(prerequisites.map((p) => p.requires))) {
      report(`prerequisite "${slug}" listed twice`);
    }
    const groups = new Map<number, typeof prerequisites>();
    for (const p of prerequisites) {
      if (p.altGroup === undefined) continue;
      groups.set(p.altGroup, [...(groups.get(p.altGroup) ?? []), p]);
    }
    for (const [group, members] of groups) {
      if (members.length < 2 || members.some((p) => p.kind !== "required")) {
        report(`alt group ${group} needs at least two required prerequisites`);
      }
    }

    if (c.resources.length === 0) report("has no training resource");
    for (const r of c.resources) {
      if (!r.title.trim()) report("a training resource has no title");
      if (!isHttps(r.url)) report(`resource URL "${r.url}" must be an https URL`);
      if (!(RESOURCE_KINDS as readonly string[]).includes(r.kind)) {
        report(`resource "${r.title}" has unknown kind "${r.kind}"`);
      }
    }
    for (const url of duplicates(c.resources.map((r) => r.url))) {
      report(`resource URL ${url} listed twice`);
    }
  }

  const cycle = findCycle(seed.certifications);
  if (cycle) problems.push(`prerequisite cycle: ${cycle.join(" -> ")}`);

  return problems;
}
