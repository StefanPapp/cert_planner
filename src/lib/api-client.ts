import { z } from "zod";
import { CERT_STATUSES, LEVELS, PREREQ_KINDS, RESOURCE_KINDS } from "./catalogue";
import type { Catalogue, CertDetail } from "./types";

const summaryShape = {
  slug: z.string(),
  name: z.string(),
  code: z.string().nullable(),
  vendor: z.string(),
  primaryRole: z.string(),
  roles: z.array(z.string()),
  level: z.enum(LEVELS),
  status: z.enum(CERT_STATUSES),
  priceUsd: z.number().nullable(),
};

const catalogueSchema: z.ZodType<Catalogue> = z.object({
  vendors: z.array(
    z.object({ slug: z.string(), name: z.string(), color: z.string(), url: z.string() })
  ),
  roles: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      color: z.string(),
      sortOrder: z.number(),
    })
  ),
  certifications: z.array(z.object(summaryShape)),
  links: z.array(
    z.object({
      from: z.string(),
      to: z.string(),
      kind: z.enum(PREREQ_KINDS),
      altGroup: z.number().nullable(),
    })
  ),
});

const refSchema = z.object({
  slug: z.string(),
  name: z.string(),
  vendor: z.string(),
  kind: z.enum(PREREQ_KINDS),
  altGroup: z.number().nullable(),
});

const detailSchema: z.ZodType<CertDetail> = z.object({
  ...summaryShape,
  description: z.string(),
  examUrl: z.string(),
  durationMinutes: z.number().nullable(),
  validityMonths: z.number().nullable(),
  retirementDate: z.string().nullable(),
  lastVerified: z.string(),
  notes: z.string().nullable(),
  prerequisites: z.array(refSchema),
  leadsTo: z.array(refSchema),
  resources: z.array(
    z.object({
      title: z.string(),
      url: z.string(),
      kind: z.enum(RESOURCE_KINDS),
      provider: z.string().nullable(),
      isOfficial: z.boolean(),
      isFree: z.boolean(),
    })
  ),
});

/** GET + schema check. Null on any network, HTTP or shape failure. */
async function getJson<T>(url: string, schema: z.ZodType<T>): Promise<T | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const parsed = schema.safeParse(await res.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function fetchCatalogue(): Promise<Catalogue | null> {
  return getJson("/api/catalogue", catalogueSchema);
}

export function fetchCertification(slug: string): Promise<CertDetail | null> {
  return getJson(`/api/certifications/${encodeURIComponent(slug)}`, detailSchema);
}
