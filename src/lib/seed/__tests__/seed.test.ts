import { describe, it, expect } from "vitest";
import { SEED } from "..";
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
});
