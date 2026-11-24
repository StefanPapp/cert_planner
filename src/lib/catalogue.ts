export const LEVELS = [
  "Foundational",
  "Associate",
  "Professional",
  "Specialty",
] as const;

export const CERT_STATUSES = ["Active", "Beta", "Retiring"] as const;

export const PREREQ_KINDS = ["required", "recommended"] as const;

export const RESOURCE_KINDS = [
  "exam guide",
  "learning path",
  "course",
  "practice exam",
  "docs",
  "book",
] as const;

/** Colour for a vendor or role the catalogue does not know. */
export const FALLBACK_COLOR = "#64748b";
