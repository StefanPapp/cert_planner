import { RESOURCE_KINDS } from "./catalogue";
import type { SqlClient } from "./db";
import type {
  Catalogue,
  CertDetail,
  CertRef,
  CertStatus,
  CertSummary,
  Level,
  PrereqKind,
  PrereqLink,
  ResourceKind,
  Role,
  TrainingResource,
  Vendor,
} from "./types";

interface SummaryRow {
  id: number;
  slug: string;
  name: string;
  code: string | null;
  vendor: string;
  primary_role: string;
  level: Level;
  status: CertStatus;
  /** NUMERIC arrives as a string. */
  price_usd: string | null;
}

const SUMMARY_SELECT = `
  SELECT c.id, c.slug, c.name, c.code, v.slug AS vendor, r.slug AS primary_role,
         c.level, c.status, c.price_usd
  FROM certifications c
  JOIN vendors v ON v.id = c.vendor_id
  JOIN roles r ON r.id = c.primary_role_id`;

/**
 * A certification disappears on the day after its retirement date, even if
 * nobody has removed it from the seed yet. `alias` is the table alias.
 */
const current = (alias: string) =>
  `(${alias}.retirement_date IS NULL OR ${alias}.retirement_date >= CURRENT_DATE)`;

const SUMMARY_ORDER = "ORDER BY LOWER(v.name), LOWER(c.name), c.slug";

/** Role slugs per certification id: primary role first, then by sort order. */
async function rolesByCertification(db: SqlClient): Promise<Map<number, string[]>> {
  const rows = await db.query<{ certification_id: number; slug: string }>(
    `SELECT cr.certification_id, r.slug
     FROM certification_roles cr
     JOIN roles r ON r.id = cr.role_id
     JOIN certifications c ON c.id = cr.certification_id
     ORDER BY cr.certification_id, (r.id <> c.primary_role_id), r.sort_order, r.slug`
  );
  const out = new Map<number, string[]>();
  for (const row of rows) {
    const list = out.get(row.certification_id);
    if (list) list.push(row.slug);
    else out.set(row.certification_id, [row.slug]);
  }
  return out;
}

function toSummary(row: SummaryRow, roles: Map<number, string[]>): CertSummary {
  return {
    slug: row.slug,
    name: row.name,
    code: row.code,
    vendor: row.vendor,
    primaryRole: row.primary_role,
    roles: roles.get(row.id) ?? [row.primary_role],
    level: row.level,
    status: row.status,
    priceUsd: row.price_usd === null ? null : Number(row.price_usd),
  };
}

export async function getCatalogue(db: SqlClient): Promise<Catalogue> {
  const [vendors, roles, rows, roleMap, links] = await Promise.all([
    db.query<Vendor>("SELECT slug, name, color, url FROM vendors ORDER BY LOWER(name), slug"),
    db.query<Role>(
      `SELECT slug, name, color, sort_order AS "sortOrder"
       FROM roles ORDER BY sort_order, name`
    ),
    db.query<SummaryRow>(
      `${SUMMARY_SELECT} WHERE ${current("c")} ${SUMMARY_ORDER}`
    ),
    rolesByCertification(db),
    db.query<PrereqLink>(
      `SELECT q.slug AS "from", c.slug AS "to", p.kind, p.alt_group AS "altGroup"
       FROM prerequisites p
       JOIN certifications c ON c.id = p.certification_id
       JOIN certifications q ON q.id = p.requires_id
       WHERE ${current("c")} AND ${current("q")}
       ORDER BY c.slug, q.slug`
    ),
  ]);
  return {
    vendors,
    roles,
    certifications: rows.map((row) => toSummary(row, roleMap)),
    links,
  };
}

export interface CertSearch {
  vendor?: string;
  role?: string;
  level?: Level;
  text?: string;
}

/** Escapes LIKE wildcards so user text is matched literally. */
function likePattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}

/** Certifications matching every given criterion. `role` matches any role. */
export async function searchCertifications(
  db: SqlClient,
  q: CertSearch
): Promise<CertSummary[]> {
  const where: string[] = [current("c")];
  const params: unknown[] = [];
  const param = (value: unknown) => {
    params.push(value);
    return `$${params.length}`;
  };

  if (q.vendor) where.push(`v.slug = ${param(q.vendor)}`);
  if (q.level) where.push(`c.level = ${param(q.level)}`);
  if (q.role) {
    where.push(
      `EXISTS (SELECT 1 FROM certification_roles cr
               JOIN roles rr ON rr.id = cr.role_id
               WHERE cr.certification_id = c.id AND rr.slug = ${param(q.role)})`
    );
  }
  const text = q.text?.trim();
  if (text) {
    const p = param(likePattern(text));
    where.push(
      `(c.name ILIKE ${p} OR c.code ILIKE ${p} OR c.description ILIKE ${p})`
    );
  }

  const [rows, roleMap] = await Promise.all([
    db.query<SummaryRow>(
      `${SUMMARY_SELECT}
       WHERE ${where.join(" AND ")}
       ${SUMMARY_ORDER}`,
      params
    ),
    rolesByCertification(db),
  ]);
  return rows.map((row) => toSummary(row, roleMap));
}

interface DetailRow extends SummaryRow {
  description: string;
  exam_url: string;
  duration_minutes: number | null;
  validity_months: number | null;
  retirement_date: string | null;
  last_verified: string | Date;
  notes: string | null;
}

interface RefRow {
  slug: string;
  name: string;
  vendor: string;
  kind: PrereqKind;
  alt_group: number | null;
}

interface ResourceRow {
  title: string;
  url: string;
  kind: ResourceKind;
  provider: string | null;
  is_official: boolean;
  is_free: boolean;
}

const toRef = (row: RefRow): CertRef => ({
  slug: row.slug,
  name: row.name,
  vendor: row.vendor,
  kind: row.kind,
  altGroup: row.alt_group,
});

export async function getCertificationBySlug(
  db: SqlClient,
  slug: string
): Promise<CertDetail | null> {
  const rows = await db.query<DetailRow>(
    `SELECT c.id, c.slug, c.name, c.code, v.slug AS vendor, r.slug AS primary_role,
            c.level, c.status, c.price_usd, c.description, c.exam_url,
            c.duration_minutes, c.validity_months,
            to_char(c.retirement_date, 'YYYY-MM-DD') AS retirement_date,
            c.last_verified, c.notes
     FROM certifications c
     JOIN vendors v ON v.id = c.vendor_id
     JOIN roles r ON r.id = c.primary_role_id
     WHERE c.slug = $1 AND ${current("c")}`,
    [slug]
  );
  const row = rows[0];
  if (!row) return null;

  const refQuery = (mine: string, other: string) =>
    db.query<RefRow>(
      `SELECT o.slug, o.name, v.slug AS vendor, p.kind, p.alt_group
       FROM prerequisites p
       JOIN certifications o ON o.id = p.${other}
       JOIN vendors v ON v.id = o.vendor_id
       WHERE p.${mine} = $1 AND ${current("o")}
       ORDER BY p.alt_group NULLS FIRST, p.kind DESC, o.name`,
      [row.id]
    );

  const [roleMap, prerequisites, leadsTo, resources] = await Promise.all([
    rolesByCertification(db),
    refQuery("certification_id", "requires_id"),
    refQuery("requires_id", "certification_id"),
    db.query<ResourceRow>(
      `SELECT title, url, kind, provider, is_official, is_free
       FROM training_resources
       WHERE certification_id = $1
       ORDER BY is_official DESC, array_position($2::text[], kind), id`,
      [row.id, `{${RESOURCE_KINDS.map((k) => `"${k}"`).join(",")}}`]
    ),
  ]);

  return {
    ...toSummary(row, roleMap),
    description: row.description,
    examUrl: row.exam_url,
    durationMinutes: row.duration_minutes,
    validityMonths: row.validity_months,
    retirementDate: row.retirement_date,
    lastVerified: new Date(row.last_verified).toISOString(),
    notes: row.notes,
    prerequisites: prerequisites.map(toRef),
    leadsTo: leadsTo.map(toRef),
    resources: resources.map(
      (r): TrainingResource => ({
        title: r.title,
        url: r.url,
        kind: r.kind,
        provider: r.provider,
        isOfficial: r.is_official,
        isFree: r.is_free,
      })
    ),
  };
}
