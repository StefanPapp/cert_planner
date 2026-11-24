import type { SqlClient } from "../db";
import type { SeedCatalogue } from "./types";
import { validateSeed } from "./validate";

/** Arbitrary constant: serialises concurrent seed runs (e.g. two cold starts). */
const SEED_LOCK_KEY = 727274;

export interface ApplySeedOptions {
  /**
   * Version of this seed. With a version, the seed is applied only when the
   * database holds an older one (or none), and the version is recorded.
   * Without one it is always applied.
   */
  version?: number;
}

/**
 * Makes the database match the seed: upserts vendors, roles and
 * certifications by slug (ids are kept), deletes what the seed no longer
 * contains, and replaces roles, prerequisites and training resources.
 * Runs in one transaction; an invalid seed changes nothing.
 *
 * @returns false when the database already holds this or a newer version.
 */
export async function applySeed(
  db: SqlClient,
  seed: SeedCatalogue,
  options: ApplySeedOptions = {}
): Promise<boolean> {
  const problems = validateSeed(seed);
  if (problems.length > 0) {
    throw new Error(`Invalid seed:\n- ${problems.join("\n- ")}`);
  }

  const certs = seed.certifications;
  const json = (value: unknown) => JSON.stringify(value);

  const { version } = options;

  return db.transaction(async (tx) => {
    await tx.query("SELECT pg_advisory_xact_lock($1)", [SEED_LOCK_KEY]);

    if (version !== undefined) {
      const [meta] = await tx.query<{ version: number }>(
        "SELECT version FROM seed_meta WHERE id = 1"
      );
      if (meta && meta.version >= version) return false;
    }

    await tx.query(
      `INSERT INTO vendors (slug, name, color, url)
       SELECT slug, name, color, url
       FROM jsonb_to_recordset($1::jsonb) AS x(slug text, name text, color text, url text)
       ON CONFLICT (slug) DO UPDATE
         SET name = EXCLUDED.name, color = EXCLUDED.color, url = EXCLUDED.url`,
      [json(seed.vendors)]
    );
    await tx.query(
      `INSERT INTO roles (slug, name, color, sort_order)
       SELECT slug, name, color, "sortOrder"
       FROM jsonb_to_recordset($1::jsonb)
         AS x(slug text, name text, color text, "sortOrder" integer)
       ON CONFLICT (slug) DO UPDATE
         SET name = EXCLUDED.name, color = EXCLUDED.color,
             sort_order = EXCLUDED.sort_order`,
      [json(seed.roles)]
    );

    await tx.query(
      `DELETE FROM certifications
       WHERE slug NOT IN (SELECT jsonb_array_elements_text($1::jsonb))`,
      [json(certs.map((c) => c.slug))]
    );
    await tx.query(
      `INSERT INTO certifications
         (slug, vendor_id, primary_role_id, name, code, level, description, exam_url,
          price_usd, duration_minutes, validity_months, status, retirement_date,
          last_verified, notes)
       SELECT x.slug, v.id, r.id, x.name, x.code, x.level, x.description, x."examUrl",
              x."priceUsd"::numeric, x."durationMinutes", x."validityMonths",
              COALESCE(x.status, 'Active'), x."retirementDate"::date,
              (x."lastVerified" || 'T00:00:00Z')::timestamptz, x.notes
       FROM jsonb_to_recordset($1::jsonb) AS x(
              slug text, vendor text, "primaryRole" text, name text, code text,
              level text, description text, "examUrl" text, "priceUsd" text,
              "durationMinutes" integer, "validityMonths" integer, status text,
              "retirementDate" text, "lastVerified" text, notes text)
       JOIN vendors v ON v.slug = x.vendor
       JOIN roles r ON r.slug = x."primaryRole"
       ON CONFLICT (slug) DO UPDATE SET
         vendor_id = EXCLUDED.vendor_id,
         primary_role_id = EXCLUDED.primary_role_id,
         name = EXCLUDED.name,
         code = EXCLUDED.code,
         level = EXCLUDED.level,
         description = EXCLUDED.description,
         exam_url = EXCLUDED.exam_url,
         price_usd = EXCLUDED.price_usd,
         duration_minutes = EXCLUDED.duration_minutes,
         validity_months = EXCLUDED.validity_months,
         status = EXCLUDED.status,
         retirement_date = EXCLUDED.retirement_date,
         last_verified = EXCLUDED.last_verified,
         notes = EXCLUDED.notes`,
      [json(certs)]
    );

    // Only now: certifications have been moved off vendors / roles that go away.
    await tx.query(
      `DELETE FROM vendors
       WHERE slug NOT IN (SELECT jsonb_array_elements_text($1::jsonb))`,
      [json(seed.vendors.map((v) => v.slug))]
    );
    await tx.query(
      `DELETE FROM roles
       WHERE slug NOT IN (SELECT jsonb_array_elements_text($1::jsonb))`,
      [json(seed.roles.map((r) => r.slug))]
    );

    await tx.query("DELETE FROM certification_roles");
    await tx.query(
      `INSERT INTO certification_roles (certification_id, role_id)
       SELECT c.id, r.id
       FROM jsonb_to_recordset($1::jsonb) AS x(cert text, role text)
       JOIN certifications c ON c.slug = x.cert
       JOIN roles r ON r.slug = x.role`,
      [json(certs.flatMap((c) => c.roles.map((role) => ({ cert: c.slug, role }))))]
    );

    await tx.query("DELETE FROM prerequisites");
    await tx.query(
      `INSERT INTO prerequisites (certification_id, requires_id, kind, alt_group)
       SELECT c.id, q.id, x.kind, x."altGroup"
       FROM jsonb_to_recordset($1::jsonb)
         AS x(cert text, requires text, kind text, "altGroup" integer)
       JOIN certifications c ON c.slug = x.cert
       JOIN certifications q ON q.slug = x.requires`,
      [
        json(
          certs.flatMap((c) =>
            (c.prerequisites ?? []).map((p) => ({ cert: c.slug, ...p }))
          )
        ),
      ]
    );

    await tx.query("DELETE FROM training_resources");
    await tx.query(
      `INSERT INTO training_resources
         (certification_id, title, url, kind, provider, is_official, is_free)
       SELECT c.id, x.title, x.url, x.kind, x.provider,
              COALESCE(x.official, false), COALESCE(x.free, false)
       FROM jsonb_to_recordset($1::jsonb)
         AS x(cert text, title text, url text, kind text, provider text,
              official boolean, free boolean, ord integer)
       JOIN certifications c ON c.slug = x.cert
       ORDER BY c.id, x.ord`,
      [
        json(
          certs.flatMap((c) =>
            // `ord` keeps the seed's order: ids are assigned in insert order.
            c.resources.map((r, ord) => ({ cert: c.slug, ord, ...r }))
          )
        ),
      ]
    );

    if (version !== undefined) {
      await tx.query(
        `INSERT INTO seed_meta (id, version) VALUES (1, $1)
         ON CONFLICT (id) DO UPDATE SET version = EXCLUDED.version, applied_at = now()`,
        [version]
      );
    }
    return true;
  });
}
