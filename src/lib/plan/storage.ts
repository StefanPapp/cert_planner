import { EMPTY_PLAN, PLAN_STORAGE_KEY, parsePlan, type Plan } from "./plan";

/** Reads the plan. Missing, blocked or corrupt storage yields the empty plan. */
export function loadPlan(storage: Pick<Storage, "getItem"> | undefined): Plan {
  if (!storage) return EMPTY_PLAN;
  try {
    return parsePlan(storage.getItem(PLAN_STORAGE_KEY));
  } catch {
    return EMPTY_PLAN;
  }
}

/**
 * Writes the plan. Storage can be missing (private mode) or full; the plan
 * then lives for this page view only, which is better than failing the edit.
 */
export function savePlan(
  storage: Pick<Storage, "setItem"> | undefined,
  plan: Plan
): void {
  try {
    storage?.setItem(PLAN_STORAGE_KEY, JSON.stringify(plan));
  } catch {
    // Deliberately ignored, see above.
  }
}
