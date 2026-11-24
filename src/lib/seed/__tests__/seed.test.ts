import { createHash } from "node:crypto";
import { describe, it, expect } from "vitest";
import { SEED, SEED_HASH, SEED_VERSION } from "..";
import { createTestDb } from "../../db-test";
import { getCatalogue } from "../../queries";
import { validateSeed } from "../validate";

describe("the catalogue seed", () => {
  it("is valid", () => {
    expect(validateSeed(SEED)).toEqual([]);
  });

  it.each(["aws", "azure", "gcp", "databricks", "snowflake"])(
    "covers %s with at least three certifications",
    (vendor) => {
      const n = SEED.certifications.filter((c) => c.vendor === vendor).length;
      expect(n).toBeGreaterThanOrEqual(3);
    }
  );

  it("gives every certification an official exam guide or learning path", () => {
    const missing = SEED.certifications
      .filter(
        (c) =>
          !c.resources.some(
            (r) => r.official && (r.kind === "exam guide" || r.kind === "learning path")
          )
      )
      .map((c) => c.slug);
    expect(missing).toEqual([]);
  });

  it("uses every vendor and every role", () => {
    const vendors = new Set(SEED.certifications.map((c) => c.vendor));
    const roles = new Set(SEED.certifications.flatMap((c) => c.roles));
    expect(SEED.vendors.filter((v) => !vendors.has(v.slug))).toEqual([]);
    expect(SEED.roles.filter((r) => !roles.has(r.slug))).toEqual([]);
  });

  it("points every exam page at the vendor's own site", () => {
    const hosts: Record<string, RegExp> = {
      aws: /(^|\.)amazon\.com$/,
      azure: /(^|\.)microsoft\.com$/,
      gcp: /(^|\.)google\.com$/,
      databricks: /(^|\.)databricks\.com$/,
      snowflake: /(^|\.)snowflake\.com$/,
    };
    const foreign = SEED.certifications
      .filter((c) => hosts[c.vendor] && !hosts[c.vendor].test(new URL(c.examUrl).hostname))
      .map((c) => `${c.slug}: ${c.examUrl}`);
    expect(foreign).toEqual([]);
  });

  it("loads into the database", async () => {
    const db = await createTestDb(SEED);
    const catalogue = await getCatalogue(db);
    const retired = SEED.certifications.filter(
      (c) => c.retirementDate && c.retirementDate < new Date().toISOString().slice(0, 10)
    ).length;
    expect(catalogue.certifications).toHaveLength(SEED.certifications.length - retired);
    expect(catalogue.vendors).toHaveLength(SEED.vendors.length);
  });

  it("has a version bump for every content change", () => {
    const hash = createHash("sha256").update(JSON.stringify(SEED)).digest("hex");
    expect(
      hash,
      `The seed changed. In src/lib/seed/index.ts increase SEED_VERSION (now ${SEED_VERSION}) ` +
        `and set SEED_HASH to "${hash}". Deployments only load a seed with a higher version.`
    ).toBe(SEED_HASH);
  });
});
