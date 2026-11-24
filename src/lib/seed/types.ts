import type {
  CertStatus,
  Level,
  PrereqKind,
  ResourceKind,
  Role,
  Vendor,
} from "../types";

export interface SeedResource {
  title: string;
  url: string;
  kind: ResourceKind;
  provider?: string;
  official?: boolean;
  free?: boolean;
}

export interface SeedPrerequisite {
  /** Slug of the certification that should be held first. */
  requires: string;
  kind: PrereqKind;
  /** Required prerequisites sharing a number are alternatives (any one of). */
  altGroup?: number;
}

export interface SeedCertification {
  slug: string;
  name: string;
  code?: string;
  /** Vendor slug. */
  vendor: string;
  level: Level;
  primaryRole: string;
  /** Role slugs; must include primaryRole. */
  roles: string[];
  description: string;
  /** The vendor's own page for this certification. */
  examUrl: string;
  /** USD list price as a decimal string with two places, e.g. "150.00". */
  priceUsd?: string;
  durationMinutes?: number;
  validityMonths?: number;
  /** Defaults to "Active". */
  status?: CertStatus;
  /** YYYY-MM-DD; required when status is "Retiring". */
  retirementDate?: string;
  /** YYYY-MM-DD of the last check against the vendor's site. */
  lastVerified: string;
  notes?: string;
  prerequisites?: SeedPrerequisite[];
  resources: SeedResource[];
}

export interface SeedCatalogue {
  vendors: Vendor[];
  roles: Role[];
  certifications: SeedCertification[];
}
