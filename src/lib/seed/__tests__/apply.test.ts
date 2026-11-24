import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb } from "../../db-test";
import type { SqlClient } from "../../db";
import { applySeed } from "../apply";
import { cert, fixture } from "./fixture";

async function counts(db: SqlClient): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const table of [
    "vendors",
    "roles",
    "certifications",
    "certification_roles",
    "prerequisites",
    "training_resources",
  ]) {
    const [{ n }] = await db.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM ${table}`
    );
    out[table] = n;
  }
  return out;
}

const ids = (db: SqlClient) =>
  db.query<{ slug: string; id: number }>(
    "SELECT slug, id FROM certifications ORDER BY slug"
  );

describe("applySeed", () => {
  let db: SqlClient;
  beforeEach(async () => {
    db = await createTestDb();
  });

  it("loads the fixture", async () => {
    await applySeed(db, fixture());
    expect(await counts(db)).toEqual({
      vendors: 2,
      roles: 2,
      certifications: 3,
      certification_roles: 4,
      prerequisites: 2,
      training_resources: 6,
    });
    const [c] = await db.query<{ price_usd: string | null; status: string }>(
      "SELECT price_usd, status FROM certifications WHERE slug = 'c'"
    );
    expect(c).toEqual({ price_usd: null, status: "Active" });
    const [a] = await db.query<{ price_usd: string }>(
      "SELECT price_usd FROM certifications WHERE slug = 'a'"
    );
    expect(a.price_usd).toBe("100.00");
  });

  it("is idempotent and keeps ids", async () => {
    await applySeed(db, fixture());
    const before = await ids(db);
    await applySeed(db, fixture());
    expect(await ids(db)).toEqual(before);
    expect((await counts(db)).training_resources).toBe(6);
  });

  it("updates changed rows in place and deletes removed ones", async () => {
    await applySeed(db, fixture());
    const before = await ids(db);

    const next = fixture();
    next.certifications = [
      cert("a", { level: "Foundational", name: "Renamed A" }),
      cert("b", { prerequisites: [{ requires: "a", kind: "recommended" }] }),
    ];
    next.vendors = [next.vendors[0]];
    await applySeed(db, next);

    const after = await db.query<{ slug: string; id: number; name: string }>(
      "SELECT slug, id, name FROM certifications ORDER BY slug"
    );
    expect(after.map((r) => r.slug)).toEqual(["a", "b"]);
    expect(after[0].id).toBe(before[0].id);
    expect(after[0].name).toBe("Renamed A");
    expect(await counts(db)).toMatchObject({ vendors: 1, prerequisites: 1 });
    const [p] = await db.query<{ kind: string }>("SELECT kind FROM prerequisites");
    expect(p.kind).toBe("recommended");
  });

  it("rejects an invalid seed and leaves the data unchanged", async () => {
    await applySeed(db, fixture());
    const before = await counts(db);
    const bad = fixture();
    bad.certifications[0].vendor = "nope";
    await expect(applySeed(db, bad)).rejects.toThrow(/invalid seed/i);
    expect(await counts(db)).toEqual(before);
  });
});
