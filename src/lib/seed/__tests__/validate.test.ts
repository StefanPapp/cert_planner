import { describe, it, expect } from "vitest";
import { validateSeed } from "../validate";
import { cert, fixture } from "./fixture";
import type { SeedCatalogue, SeedCertification } from "../types";

function withCerts(...certs: SeedCertification[]): SeedCatalogue {
  return { ...fixture(), certifications: certs };
}

describe("validateSeed", () => {
  it("accepts the fixture", () => {
    expect(validateSeed(fixture())).toEqual([]);
  });

  const cases: [string, SeedCatalogue, RegExp][] = [
    ["duplicate slug", withCerts(cert("a"), cert("a")), /a.*duplicate/i],
    ["bad slug", withCerts(cert("Bad Slug")), /Bad Slug.*slug/i],
    ["unknown vendor", withCerts(cert("a", { vendor: "nope" })), /a.*vendor.*nope/i],
    [
      "unknown role",
      withCerts(cert("a", { roles: ["data-engineering", "nope"] })),
      /a.*role.*nope/i,
    ],
    [
      "primary role not in roles",
      withCerts(cert("a", { primaryRole: "ml-engineering" })),
      /a.*primary role/i,
    ],
    [
      "prerequisite to unknown slug",
      withCerts(cert("a", { prerequisites: [{ requires: "zzz", kind: "required" }] })),
      /a.*zzz/i,
    ],
    [
      "self prerequisite",
      withCerts(cert("a", { prerequisites: [{ requires: "a", kind: "required" }] })),
      /a.*itself/i,
    ],
    [
      "duplicate prerequisite",
      withCerts(
        cert("a"),
        cert("b", {
          prerequisites: [
            { requires: "a", kind: "required" },
            { requires: "a", kind: "recommended" },
          ],
        })
      ),
      /b.*a.*twice/i,
    ],
    [
      "cycle",
      withCerts(
        cert("a", { prerequisites: [{ requires: "b", kind: "recommended" }] }),
        cert("b", { prerequisites: [{ requires: "a", kind: "required" }] })
      ),
      /cycle/i,
    ],
    ["http exam url", withCerts(cert("a", { examUrl: "http://acme.example/a" })), /a.*https/i],
    [
      "javascript resource url",
      withCerts(
        cert("a", {
          resources: [{ title: "x", url: "javascript:alert(1)", kind: "course" }],
        })
      ),
      /a.*https/i,
    ],
    [
      "alt group with one row",
      withCerts(
        cert("a"),
        cert("b", { prerequisites: [{ requires: "a", kind: "required", altGroup: 1 }] })
      ),
      /b.*alt group 1/i,
    ],
    [
      "alt group with a recommended row",
      withCerts(
        cert("a"),
        cert("b"),
        cert("c", {
          prerequisites: [
            { requires: "a", kind: "required", altGroup: 1 },
            { requires: "b", kind: "recommended", altGroup: 1 },
          ],
        })
      ),
      /c.*alt group 1/i,
    ],
    ["bad price", withCerts(cert("a", { priceUsd: "100" })), /a.*price/i],
    ["retiring without date", withCerts(cert("a", { status: "Retiring" })), /a.*retirement/i],
    ["bad lastVerified", withCerts(cert("a", { lastVerified: "yesterday" })), /a.*lastVerified/i],
    ["no resources", withCerts(cert("a", { resources: [] })), /a.*resource/i],
    [
      "a date that does not exist",
      withCerts(cert("a", { lastVerified: "2026-02-31" })),
      /a.*lastVerified/i,
    ],
    ["a price beyond NUMERIC(8,2)", withCerts(cert("a", { priceUsd: "1000000.00" })), /a.*price/i],
    [
      "a retirement date without Retiring status",
      withCerts(cert("a", { retirementDate: "2027-01-01" })),
      /a.*retirement/i,
    ],
    [
      "duplicate resource url",
      withCerts(
        cert("a", {
          resources: [
            { title: "x", url: "https://x.example/1", kind: "course" },
            { title: "y", url: "https://x.example/1", kind: "docs" },
          ],
        })
      ),
      /a.*https:\/\/x\.example\/1.*twice/i,
    ],
    [
      "unknown level",
      withCerts(cert("a", { level: "Expert" as SeedCertification["level"] })),
      /a.*level/i,
    ],
  ];

  it.each(cases)("reports: %s", (_name, seed, pattern) => {
    const problems = validateSeed(seed);
    expect(problems.join("\n")).toMatch(pattern);
  });

  it("reports duplicate vendor and role slugs", () => {
    const seed = fixture();
    seed.vendors.push({ ...seed.vendors[0] });
    seed.roles.push({ ...seed.roles[0] });
    const problems = validateSeed(seed).join("\n");
    expect(problems).toMatch(/vendor.*acme.*duplicate/i);
    expect(problems).toMatch(/role.*ml-engineering.*duplicate/i);
  });
});
