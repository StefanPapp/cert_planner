import { describe, it, expect, beforeAll } from "vitest";
import { createTestDb } from "../db-test";
import type { SqlClient } from "../db";
import {
  getCatalogue,
  getCertificationBySlug,
  searchCertifications,
} from "../queries";
import { fixture } from "../seed/__tests__/fixture";

describe("queries", () => {
  let db: SqlClient;
  beforeAll(async () => {
    db = await createTestDb(fixture());
  });

  it("getCatalogue returns vendors, roles by sort order, certifications and links", async () => {
    const c = await getCatalogue(db);
    expect(c.vendors.map((v) => v.slug)).toEqual(["acme", "globex"]);
    expect(c.roles).toEqual([
      { slug: "data-engineering", name: "Data Engineering", color: "#aaaaaa", sortOrder: 1 },
      { slug: "ml-engineering", name: "ML Engineering", color: "#bbbbbb", sortOrder: 2 },
    ]);
    expect(c.certifications.map((x) => x.slug)).toEqual(["a", "b", "c"]);
    expect(c.certifications[0]).toEqual({
      slug: "a",
      name: "Cert A",
      code: "X-a",
      vendor: "acme",
      primaryRole: "data-engineering",
      roles: ["data-engineering"],
      level: "Foundational",
      status: "Active",
      priceUsd: 100,
    });
    const last = c.certifications[2];
    expect(last.priceUsd).toBeNull();
    expect(last.code).toBeNull();
    // Primary role first, then by sort order.
    expect(last.roles).toEqual(["ml-engineering", "data-engineering"]);
    expect(c.links).toEqual([
      { from: "a", to: "b", kind: "required", altGroup: null },
      { from: "b", to: "c", kind: "recommended", altGroup: null },
    ]);
  });

  it("getCertificationBySlug returns the full detail", async () => {
    const b = await getCertificationBySlug(db, "b");
    expect(b).toMatchObject({
      slug: "b",
      vendor: "acme",
      description: "About b",
      examUrl: "https://acme.example/b",
      durationMinutes: 90,
      validityMonths: 24,
      retirementDate: null,
      lastVerified: "2026-11-24T00:00:00.000Z",
      notes: null,
      prerequisites: [
        { slug: "a", name: "Cert A", vendor: "acme", kind: "required", altGroup: null },
      ],
      leadsTo: [
        { slug: "c", name: "Cert C", vendor: "globex", kind: "recommended", altGroup: null },
      ],
    });
    // Official first, then in the order of RESOURCE_KINDS.
    expect(b?.resources).toEqual([
      {
        title: "Exam guide",
        url: "https://acme.example/b/guide",
        kind: "exam guide",
        provider: "Acme",
        isOfficial: true,
        isFree: true,
      },
      {
        title: "Course",
        url: "https://train.example/b/course",
        kind: "course",
        provider: "Train",
        isOfficial: false,
        isFree: false,
      },
    ]);
  });

  it("getCertificationBySlug returns null for an unknown slug", async () => {
    expect(await getCertificationBySlug(db, "nope")).toBeNull();
  });

  it("searchCertifications filters by vendor, role, level and text", async () => {
    const slugs = async (q: Parameters<typeof searchCertifications>[1]) =>
      (await searchCertifications(db, q)).map((c) => c.slug);

    expect(await slugs({})).toEqual(["a", "b", "c"]);
    expect(await slugs({ vendor: "globex" })).toEqual(["c"]);
    // Secondary roles match too.
    expect(await slugs({ role: "data-engineering" })).toEqual(["a", "b", "c"]);
    expect(await slugs({ role: "ml-engineering" })).toEqual(["c"]);
    expect(await slugs({ level: "Foundational" })).toEqual(["a"]);
    expect(await slugs({ text: "cert b" })).toEqual(["b"]);
    expect(await slugs({ text: "x-a" })).toEqual(["a"]);
    expect(await slugs({ text: "PRODUCTION" })).toEqual(["c"]);
    expect(await slugs({ vendor: "acme", level: "Associate" })).toEqual(["b"]);
    // LIKE wildcards in user text are literal.
    expect(await slugs({ text: "%" })).toEqual([]);
  });
});
