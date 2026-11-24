import { describe, it, expect } from "vitest";
import { shortLabel } from "../label";

describe("shortLabel", () => {
  it.each([
    ["AWS Certified Data Engineer - Associate", ["Data Engineer -", "Associate"]],
    [
      "Microsoft Certified: Azure Databricks Data Engineer Associate",
      ["Azure Databricks Data", "Engineer Associate"],
    ],
    ["Databricks Certified Data Analyst Associate", ["Data Analyst Associate"]],
    ["SnowPro Core Certification", ["SnowPro Core"]],
    ["Professional Data Engineer", ["Professional Data", "Engineer"]],
    [
      "NVIDIA-Certified Associate: Generative AI LLMs",
      ["Associate: Generative", "AI LLMs"],
    ],
    // Stripping the prefix must not leave a single generic word.
    ["Confluent Cloud Certified Operator", ["Confluent Cloud", "Certified Operator"]],
  ])("%s", (name, lines) => {
    expect(shortLabel(name)).toEqual(lines);
  });

  it("uses at most three lines and marks the cut", () => {
    const lines = shortLabel(
      "Microsoft Certified: Agentic AI Business Solutions Architect Expert With Extra Words Added"
    );
    expect(lines).toHaveLength(3);
    expect(lines[2].endsWith("…")).toBe(true);
  });

  it("keeps a single long word whole", () => {
    expect(shortLabel("Supercalifragilisticexpialidocious")).toEqual([
      "Supercalifragilisticexpialidocious",
    ]);
  });
});
