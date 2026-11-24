import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb } from "../db-test";
import type { SqlClient } from "../db";

async function seedMinimal(db: SqlClient): Promise<{ a: number; b: number }> {
  await db.query(
    "INSERT INTO vendors (slug, name, color, url) VALUES ('v', 'V', '#fff', 'https://v.example')"
  );
  await db.query(
    "INSERT INTO roles (slug, name, color, sort_order) VALUES ('r', 'R', '#fff', 1)"
  );
  const insert = (slug: string) =>
    db.query<{ id: number }>(
      `INSERT INTO certifications
         (slug, vendor_id, primary_role_id, name, level, description, exam_url, status, last_verified)
       VALUES ($1, (SELECT id FROM vendors), (SELECT id FROM roles), $1, 'Associate', 'd',
               'https://v.example/x', 'Active', now())
       RETURNING id`,
      [slug]
    );
  const [a] = await insert("a");
  const [b] = await insert("b");
  return { a: a.id, b: b.id };
}

describe("schema", () => {
  let db: SqlClient;
  beforeEach(async () => {
    db = await createTestDb();
  });

  it("creates the catalogue tables", async () => {
    const rows = await db.query<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY 1"
    );
    expect(rows.map((r) => r.table_name)).toEqual([
      "certification_roles",
      "certifications",
      "prerequisites",
      "roles",
      "seed_meta",
      "training_resources",
      "vendors",
    ]);
  });

  it("rejects an unknown level", async () => {
    await seedMinimal(db);
    await expect(
      db.query("UPDATE certifications SET level = 'Expert' WHERE slug = 'a'")
    ).rejects.toThrow();
  });

  it("rejects a self-prerequisite", async () => {
    const { a } = await seedMinimal(db);
    await expect(
      db.query(
        "INSERT INTO prerequisites (certification_id, requires_id, kind) VALUES ($1, $1, 'required')",
        [a]
      )
    ).rejects.toThrow();
  });

  it("cascades deletes to roles, prerequisites and resources", async () => {
    const { a, b } = await seedMinimal(db);
    await db.query(
      "INSERT INTO certification_roles (certification_id, role_id) VALUES ($1, (SELECT id FROM roles))",
      [a]
    );
    await db.query(
      "INSERT INTO prerequisites (certification_id, requires_id, kind) VALUES ($1, $2, 'required')",
      [b, a]
    );
    await db.query(
      `INSERT INTO training_resources (certification_id, title, url, kind)
       VALUES ($1, 't', 'https://v.example/t', 'course')`,
      [a]
    );
    await db.query("DELETE FROM certifications WHERE id = $1", [a]);
    for (const table of ["certification_roles", "prerequisites", "training_resources"]) {
      const [{ n }] = await db.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM ${table}`
      );
      expect(n, table).toBe(0);
    }
  });
});
