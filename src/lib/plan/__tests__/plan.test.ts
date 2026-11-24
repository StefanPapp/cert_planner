import { describe, it, expect } from "vitest";
import {
  EMPTY_PLAN,
  addToPlan,
  importPlan,
  parsePlan,
  planCost,
  planWarnings,
  removeFromPlan,
  sortPlan,
  unknownSlugs,
  updatePlanItem,
  type Plan,
  type PlanItem,
} from "../plan";
import type { CertSummary, PrereqLink } from "../../types";

const item = (slug: string, over: Partial<PlanItem> = {}): PlanItem => ({
  slug,
  status: "planned",
  targetDate: null,
  addedAt: "2026-11-01T00:00:00.000Z",
  ...over,
});
const plan = (...items: PlanItem[]): Plan => ({ items });
const link = (
  from: string,
  to: string,
  kind: PrereqLink["kind"] = "required",
  altGroup: number | null = null
): PrereqLink => ({ from, to, kind, altGroup });
const cert = (slug: string, priceUsd: number | null): CertSummary => ({
  slug,
  name: slug,
  code: null,
  vendor: "v",
  primaryRole: "r",
  roles: ["r"],
  level: "Associate",
  status: "Active",
  priceUsd,
});

describe("parsePlan", () => {
  it.each([
    ["null", null],
    ["broken JSON", "{"],
    ["an array", "[]"],
    ["a wrong status", JSON.stringify(plan({ ...item("a"), status: "done" as never }))],
    ["a bad date", JSON.stringify(plan(item("a", { targetDate: "soon" })))],
    ["a bad slug", JSON.stringify(plan(item("<script>")))],
  ])("returns the empty plan for %s", (_name, raw) => {
    expect(parsePlan(raw)).toEqual(EMPTY_PLAN);
  });

  it("reads a valid plan and keeps the first of duplicate slugs", () => {
    const stored = plan(
      item("a", { status: "passed", targetDate: "2027-01-31" }),
      item("b"),
      item("a")
    );
    expect(parsePlan(JSON.stringify(stored))).toEqual(
      plan(item("a", { status: "passed", targetDate: "2027-01-31" }), item("b"))
    );
  });
});

describe("importPlan", () => {
  it("accepts an exported plan", () => {
    const p = plan(item("a"));
    expect(importPlan(JSON.stringify(p))).toEqual({ plan: p });
  });

  it.each([
    ["text that is not JSON", "hello"],
    ["a foreign object", JSON.stringify({ name: "package", version: "1.0.0" })],
    ["an invalid item", JSON.stringify({ items: [{ slug: "a" }] })],
  ])("rejects %s with a message", (_name, text) => {
    const result = importPlan(text);
    expect(result).toHaveProperty("error");
    expect((result as { error: string }).error).toMatch(/plan/i);
  });
});

describe("editing", () => {
  const now = new Date("2026-11-24T10:00:00.000Z");

  it("adds once, as planned, without mutating", () => {
    const before = plan(item("a"));
    const after = addToPlan(before, "b", now);
    expect(after.items).toEqual([
      item("a"),
      { slug: "b", status: "planned", targetDate: null, addedAt: now.toISOString() },
    ]);
    expect(before.items).toHaveLength(1);
    expect(addToPlan(after, "b", now)).toBe(after);
  });

  it("removes and updates", () => {
    const p = plan(item("a"), item("b"));
    expect(removeFromPlan(p, "a")).toEqual(plan(item("b")));
    expect(updatePlanItem(p, "b", { status: "passed" })).toEqual(
      plan(item("a"), item("b", { status: "passed" }))
    );
    expect(updatePlanItem(p, "b", { targetDate: "2027-02-01" }).items[1].targetDate).toBe(
      "2027-02-01"
    );
    expect(updatePlanItem(p, "zzz", { status: "passed" })).toEqual(p);
  });
});

describe("sortPlan", () => {
  it("orders by target date, undated last", () => {
    const p = plan(
      item("undated"),
      item("late", { targetDate: "2027-06-01" }),
      item("early", { targetDate: "2027-01-01" })
    );
    expect(sortPlan(p, []).map((i) => i.slug)).toEqual(["early", "late", "undated"]);
  });

  it("puts prerequisites before dependants on equal dates, then by addedAt", () => {
    const p = plan(
      item("c", { addedAt: "2026-11-01T00:00:00.000Z" }),
      item("x", { addedAt: "2026-11-03T00:00:00.000Z" }),
      item("b", { addedAt: "2026-11-02T00:00:00.000Z" }),
      item("a", { addedAt: "2026-11-04T00:00:00.000Z" })
    );
    const links = [link("a", "b"), link("b", "c", "recommended")];
    expect(sortPlan(p, links).map((i) => i.slug)).toEqual(["x", "a", "b", "c"]);
  });
});

describe("planWarnings", () => {
  it("warns when a required prerequisite is not in the plan", () => {
    expect(planWarnings(plan(item("b")), [link("a", "b")])).toEqual([
      { slug: "b", kind: "missing", requires: ["a"] },
    ]);
  });

  it("does not warn for recommended prerequisites, passed items or satisfied ones", () => {
    expect(planWarnings(plan(item("b")), [link("a", "b", "recommended")])).toEqual([]);
    expect(
      planWarnings(plan(item("b", { status: "passed" })), [link("a", "b")])
    ).toEqual([]);
    expect(planWarnings(plan(item("a"), item("b")), [link("a", "b")])).toEqual([]);
  });

  it("treats an alt group as satisfied by any one member", () => {
    const links = [link("a1", "b", "required", 1), link("a2", "b", "required", 1)];
    expect(planWarnings(plan(item("b")), links)).toEqual([
      { slug: "b", kind: "missing", requires: ["a1", "a2"] },
    ]);
    expect(planWarnings(plan(item("b"), item("a2")), links)).toEqual([]);
  });

  it("warns when a prerequisite is scheduled after its dependant", () => {
    const links = [link("a", "b")];
    const late = plan(
      item("a", { targetDate: "2027-06-01" }),
      item("b", { targetDate: "2027-01-01" })
    );
    expect(planWarnings(late, links)).toEqual([
      { slug: "b", kind: "order", requires: ["a"] },
    ]);
    const passed = plan(
      item("a", { targetDate: "2027-06-01", status: "passed" }),
      item("b", { targetDate: "2027-01-01" })
    );
    expect(planWarnings(passed, links)).toEqual([]);
  });
});

describe("cost and unknown items", () => {
  const certs = [cert("a", 100), cert("b", 150.5), cert("free", null)];

  it("sums the list price of known items that are not passed", () => {
    const p = plan(
      item("a"),
      item("b", { status: "in progress" }),
      item("free"),
      item("gone")
    );
    expect(planCost(p, certs)).toBe(250.5);
    expect(planCost(updatePlanItem(p, "a", { status: "passed" }), certs)).toBe(150.5);
  });

  it("lists slugs that left the catalogue", () => {
    expect(unknownSlugs(plan(item("a"), item("gone")), certs)).toEqual(["gone"]);
  });
});
