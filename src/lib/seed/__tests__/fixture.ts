import type { SeedCatalogue, SeedCertification } from "../types";

export function cert(
  slug: string,
  overrides: Partial<SeedCertification> = {}
): SeedCertification {
  return {
    slug,
    name: `Cert ${slug.toUpperCase()}`,
    code: `X-${slug}`,
    vendor: "acme",
    level: "Associate",
    primaryRole: "data-engineering",
    roles: ["data-engineering"],
    description: `About ${slug}`,
    examUrl: `https://acme.example/${slug}`,
    priceUsd: "100.00",
    durationMinutes: 90,
    validityMonths: 24,
    lastVerified: "2026-11-24",
    resources: [
      {
        title: "Course",
        url: `https://train.example/${slug}/course`,
        kind: "course",
        provider: "Train",
      },
      {
        title: "Exam guide",
        url: `https://acme.example/${slug}/guide`,
        kind: "exam guide",
        provider: "Acme",
        official: true,
        free: true,
      },
    ],
    ...overrides,
  };
}

/** a <- b (required) <- c (recommended); c is a Globex ML cert without a price. */
export function fixture(): SeedCatalogue {
  return {
    vendors: [
      { slug: "acme", name: "Acme", color: "#111111", url: "https://acme.example" },
      { slug: "globex", name: "Globex", color: "#222222", url: "https://globex.example" },
    ],
    roles: [
      { slug: "ml-engineering", name: "ML Engineering", color: "#bbbbbb", sortOrder: 2 },
      { slug: "data-engineering", name: "Data Engineering", color: "#aaaaaa", sortOrder: 1 },
    ],
    certifications: [
      cert("a", { level: "Foundational" }),
      cert("b", { prerequisites: [{ requires: "a", kind: "required" }] }),
      cert("c", {
        vendor: "globex",
        level: "Professional",
        primaryRole: "ml-engineering",
        roles: ["ml-engineering", "data-engineering"],
        description: "Deploying models to production",
        priceUsd: undefined,
        code: undefined,
        prerequisites: [{ requires: "b", kind: "recommended" }],
      }),
    ],
  };
}
