import { describe, it, expect } from "vitest";
import {
  DEFAULT_VIEW,
  chainOf,
  colorKey,
  groupKey,
  matchesFilters,
  nodeOpacity,
  nodeRadius,
  parseView,
  serializeView,
  type View,
} from "../view";
import type { Catalogue, CertSummary, PrereqLink } from "../../types";

const cert = (over: Partial<CertSummary> = {}): CertSummary => ({
  slug: "a",
  name: "Data Engineer Associate",
  code: "DEA-C01",
  vendor: "acme",
  primaryRole: "data-engineering",
  roles: ["data-engineering", "data-architecture"],
  level: "Associate",
  status: "Active",
  priceUsd: 150,
  ...over,
});

const catalogue: Catalogue = {
  vendors: [
    { slug: "acme", name: "Acme", color: "#111", url: "https://acme.example" },
    { slug: "globex", name: "Globex", color: "#222", url: "https://globex.example" },
  ],
  roles: [
    { slug: "data-engineering", name: "Data Engineering", color: "#aaa", sortOrder: 1 },
    { slug: "data-architecture", name: "Data Architecture", color: "#bbb", sortOrder: 2 },
  ],
  certifications: [cert(), cert({ slug: "b" })],
  links: [],
};

const parse = (query: string) => parseView(new URLSearchParams(query), catalogue);

describe("parseView / serializeView", () => {
  it("serializes the default view to an empty string", () => {
    expect(serializeView(DEFAULT_VIEW)).toBe("");
    expect(parse("")).toEqual(DEFAULT_VIEW);
  });

  it("round-trips a full view", () => {
    const view: View = {
      groupBy: "role",
      filters: {
        vendors: ["acme", "globex"],
        roles: ["data-architecture"],
        levels: ["Associate", "Professional"],
        q: "data & ai",
      },
      selected: "b",
    };
    expect(parse(serializeView(view))).toEqual(view);
  });

  it("falls back to defaults for unknown values", () => {
    expect(parse("group=foo&level=Bar&vendor=nope&role=nope&cert=nope")).toEqual(
      DEFAULT_VIEW
    );
  });

  it("keeps the known values next to unknown ones and drops duplicates", () => {
    expect(parse("vendor=nope,globex,globex&level=Associate,Bar").filters).toEqual({
      vendors: ["globex"],
      roles: [],
      levels: ["Associate"],
      q: "",
    });
  });

  it("caps the search text", () => {
    expect(parse(`q=${"x".repeat(500)}`).filters.q).toHaveLength(100);
  });
});

describe("grouping and colour", () => {
  it("groups by vendor or primary role and colours by the other", () => {
    expect(groupKey(cert(), "vendor")).toBe("acme");
    expect(colorKey(cert(), "vendor")).toBe("data-engineering");
    expect(groupKey(cert(), "role")).toBe("data-engineering");
    expect(colorKey(cert(), "role")).toBe("acme");
  });

  it("sizes nodes by level", () => {
    expect(nodeRadius("Foundational")).toBe(8);
    expect(nodeRadius("Associate")).toBe(11);
    expect(nodeRadius("Professional")).toBe(14);
    expect(nodeRadius("Specialty")).toBe(14);
  });
});

describe("matchesFilters", () => {
  const none = DEFAULT_VIEW.filters;

  it("matches everything without filters", () => {
    expect(matchesFilters(cert(), none)).toBe(true);
  });

  it("matches a secondary role", () => {
    expect(matchesFilters(cert(), { ...none, roles: ["data-architecture"] })).toBe(true);
    expect(matchesFilters(cert(), { ...none, roles: ["ml-engineering"] })).toBe(false);
  });

  it("combines dimensions with AND and values with OR", () => {
    const f = { ...none, vendors: ["acme", "globex"], levels: ["Professional" as const] };
    expect(matchesFilters(cert(), f)).toBe(false);
    expect(matchesFilters(cert({ level: "Professional" }), f)).toBe(true);
  });

  it("searches name and code, ignoring case and surrounding space", () => {
    expect(matchesFilters(cert(), { ...none, q: "  engineer " })).toBe(true);
    expect(matchesFilters(cert(), { ...none, q: "dea-c" })).toBe(true);
    expect(matchesFilters(cert({ code: null }), { ...none, q: "dea-c" })).toBe(false);
  });
});

describe("chainOf", () => {
  const link = (from: string, to: string): PrereqLink => ({
    from,
    to,
    kind: "recommended",
    altGroup: null,
  });

  it("collects all prerequisites and all dependants", () => {
    const links = [link("a", "b"), link("b", "c"), link("x", "c"), link("b", "d")];
    expect(chainOf("b", links)).toEqual(new Set(["a", "b", "c", "d"]));
    expect(chainOf("c", links)).toEqual(new Set(["a", "b", "c", "x"]));
    expect(chainOf("lonely", links)).toEqual(new Set(["lonely"]));
  });

  it("terminates on a cycle", () => {
    expect(chainOf("a", [link("a", "b"), link("b", "a")])).toEqual(new Set(["a", "b"]));
  });
});

describe("nodeOpacity", () => {
  it("follows the filters when nothing is focused", () => {
    expect(nodeOpacity({ inChain: null, matches: true, filtered: true })).toBe(1);
    expect(nodeOpacity({ inChain: null, matches: false, filtered: true })).toBe(0.12);
  });

  it("puts the focused chain on top and keeps filter matches visible", () => {
    expect(nodeOpacity({ inChain: true, matches: false, filtered: true })).toBe(1);
    expect(nodeOpacity({ inChain: false, matches: true, filtered: true })).toBe(0.5);
    expect(nodeOpacity({ inChain: false, matches: false, filtered: true })).toBe(0.12);
  });

  it("dims everything outside the chain when no filter is set", () => {
    expect(nodeOpacity({ inChain: false, matches: true, filtered: false })).toBe(0.12);
  });
});
