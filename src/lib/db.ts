import { Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";
import { SEED, SEED_VERSION } from "./seed";
import { applySeed } from "./seed/apply";

neonConfig.webSocketConstructor = ws;

export interface SqlClient {
  query<T = Record<string, unknown>>(
    text: string,
    params?: unknown[]
  ): Promise<T[]>;
  transaction<T>(fn: (tx: SqlClient) => Promise<T>): Promise<T>;
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS vendors (
    id SERIAL PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    url TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS roles (
    id SERIAL PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    sort_order INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS certifications (
    id SERIAL PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    vendor_id INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
    primary_role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    code TEXT,
    level TEXT NOT NULL
      CHECK (level IN ('Foundational', 'Associate', 'Professional', 'Specialty')),
    description TEXT NOT NULL,
    exam_url TEXT NOT NULL,
    price_usd NUMERIC(8, 2),
    duration_minutes INTEGER,
    validity_months INTEGER,
    status TEXT NOT NULL DEFAULT 'Active'
      CHECK (status IN ('Active', 'Beta', 'Retiring')),
    retirement_date DATE,
    last_verified TIMESTAMPTZ NOT NULL,
    notes TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS certifications_vendor_idx ON certifications (vendor_id)`,
  `CREATE TABLE IF NOT EXISTS certification_roles (
    certification_id INTEGER NOT NULL REFERENCES certifications(id) ON DELETE CASCADE,
    role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    PRIMARY KEY (certification_id, role_id)
  )`,
  `CREATE TABLE IF NOT EXISTS prerequisites (
    certification_id INTEGER NOT NULL REFERENCES certifications(id) ON DELETE CASCADE,
    requires_id INTEGER NOT NULL REFERENCES certifications(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('required', 'recommended')),
    alt_group INTEGER,
    PRIMARY KEY (certification_id, requires_id),
    CHECK (certification_id <> requires_id)
  )`,
  `CREATE INDEX IF NOT EXISTS prerequisites_requires_idx ON prerequisites (requires_id)`,
  `CREATE TABLE IF NOT EXISTS training_resources (
    id SERIAL PRIMARY KEY,
    certification_id INTEGER NOT NULL REFERENCES certifications(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    kind TEXT NOT NULL
      CHECK (kind IN ('exam guide', 'learning path', 'course', 'practice exam', 'docs', 'book')),
    provider TEXT,
    is_official BOOLEAN NOT NULL DEFAULT false,
    is_free BOOLEAN NOT NULL DEFAULT false,
    UNIQUE (certification_id, url)
  )`,
  // Single row: which version of the seed the catalogue tables hold.
  `CREATE TABLE IF NOT EXISTS seed_meta (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    version INTEGER NOT NULL,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
];

export async function initSchema(client: SqlClient): Promise<void> {
  for (const stmt of SCHEMA_STATEMENTS) {
    await client.query(stmt);
  }
}

let _pool: Pool | null = null;
let _initPromise: Promise<void> | null = null;

function getPool(): Pool {
  if (!_pool) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL not configured");
    _pool = new Pool({ connectionString: url });
  }
  return _pool;
}

function poolClient(pool: Pool): SqlClient {
  return {
    async query<T>(text: string, params: unknown[] = []) {
      const result = await pool.query(text, params as unknown[]);
      return result.rows as T[];
    },
    async transaction<T>(fn: (tx: SqlClient) => Promise<T>): Promise<T> {
      const conn = await pool.connect();
      try {
        await conn.query("BEGIN");
        const tx: SqlClient = {
          async query<U>(text: string, params: unknown[] = []) {
            const r = await conn.query(text, params as unknown[]);
            return r.rows as U[];
          },
          async transaction() {
            throw new Error("nested transactions not supported");
          },
        };
        const out = await fn(tx);
        await conn.query("COMMIT");
        return out;
      } catch (err) {
        await conn.query("ROLLBACK");
        throw err;
      } finally {
        conn.release();
      }
    },
  };
}

type DevGlobal = typeof globalThis & { __certDevDb?: Promise<SqlClient> };

/**
 * Local development without DATABASE_URL: an in-memory Postgres (PGlite).
 * Cached on globalThis so it survives hot reloads; data is lost on restart.
 */
function getDevDb(): Promise<SqlClient> {
  const g = globalThis as DevGlobal;
  if (!g.__certDevDb) {
    console.warn(
      "DATABASE_URL is not set: using an in-memory database. Data is lost when the server restarts."
    );
    g.__certDevDb = import("./db-test")
      .then((m) => m.createTestDb(SEED))
      .catch((err) => {
        g.__certDevDb = undefined;
        throw err;
      });
  }
  return g.__certDevDb;
}

export async function getDb(): Promise<SqlClient> {
  if (!process.env.DATABASE_URL && process.env.NODE_ENV !== "production") {
    return getDevDb();
  }

  const client = poolClient(getPool());
  if (!_initPromise) {
    // Once per server instance: create the tables and load the seed if it is
    // newer than what the database holds. An older deployment that is still
    // running (or a rollback) never overwrites a newer catalogue.
    _initPromise = initSchema(client)
      .then(async () => {
        await applySeed(client, SEED, { version: SEED_VERSION });
      })
      .catch((err) => {
        _initPromise = null;
        throw err;
      });
  }
  await _initPromise;
  return client;
}
