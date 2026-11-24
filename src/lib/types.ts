import type {
  CERT_STATUSES,
  LEVELS,
  PREREQ_KINDS,
  RESOURCE_KINDS,
} from "./catalogue";

export type Level = (typeof LEVELS)[number];
export type CertStatus = (typeof CERT_STATUSES)[number];
export type PrereqKind = (typeof PREREQ_KINDS)[number];
export type ResourceKind = (typeof RESOURCE_KINDS)[number];

export interface Vendor {
  slug: string;
  name: string;
  color: string;
  url: string;
}

export interface Role {
  slug: string;
  name: string;
  color: string;
  sortOrder: number;
}

export interface CertSummary {
  slug: string;
  name: string;
  code: string | null;
  /** Vendor slug. */
  vendor: string;
  /** Role slug the certification is placed under when grouping by role. */
  primaryRole: string;
  /** All role slugs, including the primary one. */
  roles: string[];
  level: Level;
  status: CertStatus;
  priceUsd: number | null;
}

/** `from` is the prerequisite, `to` the certification that needs it. */
export interface PrereqLink {
  from: string;
  to: string;
  kind: PrereqKind;
  /** Links into the same `to` that share a group are alternatives. */
  altGroup: number | null;
}

export interface Catalogue {
  vendors: Vendor[];
  roles: Role[];
  certifications: CertSummary[];
  links: PrereqLink[];
}

export interface TrainingResource {
  title: string;
  url: string;
  kind: ResourceKind;
  provider: string | null;
  isOfficial: boolean;
  isFree: boolean;
}

/** The certification on the other end of a prerequisite relation. */
export interface CertRef {
  slug: string;
  name: string;
  vendor: string;
  kind: PrereqKind;
  altGroup: number | null;
}

export interface CertDetail extends CertSummary {
  description: string;
  examUrl: string;
  durationMinutes: number | null;
  validityMonths: number | null;
  /** ISO date (YYYY-MM-DD), set when status is "Retiring". */
  retirementDate: string | null;
  /** ISO timestamp of the last check against the vendor's site. */
  lastVerified: string;
  notes: string | null;
  prerequisites: CertRef[];
  leadsTo: CertRef[];
  resources: TrainingResource[];
}
