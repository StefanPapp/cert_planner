"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  EMPTY_PLAN,
  PLAN_STORAGE_KEY,
  addToPlan,
  removeFromPlan,
  updatePlanItem,
  type Plan,
  type PlanItem,
} from "./plan";
import { loadPlan, savePlan } from "./storage";

// One plan per browser, shared by every component through this module store.
let cached: Plan | null = null;
const listeners = new Set<() => void>();

/** localStorage, or undefined where access is blocked (throws on some browsers). */
function storage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

function getSnapshot(): Plan {
  cached ??= loadPlan(storage());
  return cached;
}

function write(plan: Plan): void {
  if (plan === cached) return;
  cached = plan;
  savePlan(storage(), plan);
  for (const notify of listeners) notify();
}

function subscribe(notify: () => void): () => void {
  // Another tab changed the plan: drop the cache and re-read.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== null && event.key !== PLAN_STORAGE_KEY) return;
    cached = null;
    notify();
  };
  listeners.add(notify);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", onStorage);
  };
}

export interface PlanApi {
  plan: Plan;
  add: (slug: string) => void;
  remove: (slug: string) => void;
  update: (slug: string, patch: Partial<Pick<PlanItem, "status" | "targetDate">>) => void;
  replace: (plan: Plan) => void;
}

/** The visitor's plan, kept in this browser's localStorage. */
export function usePlan(): PlanApi {
  const plan = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_PLAN);
  return {
    plan,
    add: useCallback((slug) => write(addToPlan(getSnapshot(), slug, new Date())), []),
    remove: useCallback((slug) => write(removeFromPlan(getSnapshot(), slug)), []),
    update: useCallback(
      (slug, patch) => write(updatePlanItem(getSnapshot(), slug, patch)),
      []
    ),
    replace: useCallback((next) => write(next), []),
  };
}
