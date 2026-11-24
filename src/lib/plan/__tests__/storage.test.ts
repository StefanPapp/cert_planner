import { describe, it, expect } from "vitest";
import { EMPTY_PLAN, PLAN_STORAGE_KEY, type Plan } from "../plan";
import { loadPlan, savePlan } from "../storage";

const plan: Plan = {
  items: [
    { slug: "a", status: "planned", targetDate: null, addedAt: "2026-11-24T00:00:00.000Z" },
  ],
};

describe("plan storage", () => {
  it("falls back to the empty plan without storage", () => {
    expect(loadPlan(undefined)).toEqual(EMPTY_PLAN);
  });

  it("falls back to the empty plan when storage throws", () => {
    const storage = {
      getItem: () => {
        throw new Error("denied");
      },
    };
    expect(loadPlan(storage)).toEqual(EMPTY_PLAN);
  });

  it("falls back to the empty plan for garbage", () => {
    expect(loadPlan({ getItem: () => "not json" })).toEqual(EMPTY_PLAN);
  });

  it("round-trips through storage under the versioned key", () => {
    const data = new Map<string, string>();
    savePlan({ setItem: (k, v) => void data.set(k, v) }, plan);
    expect([...data.keys()]).toEqual([PLAN_STORAGE_KEY]);
    expect(loadPlan({ getItem: (k) => data.get(k) ?? null })).toEqual(plan);
  });

  it("does not throw when saving fails or storage is missing", () => {
    const full = {
      setItem: () => {
        throw new Error("quota");
      },
    };
    expect(() => savePlan(full, plan)).not.toThrow();
    expect(() => savePlan(undefined, plan)).not.toThrow();
  });
});
