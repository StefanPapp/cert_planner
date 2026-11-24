"use client";

import { useRef, useState } from "react";
import { FALLBACK_COLOR } from "@/lib/catalogue";
import {
  PLAN_STATUSES,
  importPlan,
  planCost,
  planWarnings,
  sortPlan,
  unknownSlugs,
  type Plan,
  type PlanStatus,
  type PlanWarning,
} from "@/lib/plan/plan";
import type { PlanApi } from "@/lib/plan/use-plan";
import type { Catalogue } from "@/lib/types";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

function downloadPlan(plan: Plan): void {
  const blob = new Blob([JSON.stringify(plan, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "cert-plan.json";
  link.click();
  URL.revokeObjectURL(url);
}

interface PlanPanelProps {
  catalogue: Catalogue;
  plan: PlanApi;
  onClose: () => void;
  onSelect: (slug: string) => void;
}

export function PlanPanel({ catalogue, plan: api, onClose, onSelect }: PlanPanelProps) {
  const { plan } = api;
  const fileRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  /** An imported plan waiting for confirmation because it replaces a plan. */
  const [pendingImport, setPendingImport] = useState<Plan | null>(null);

  const certs = new Map(catalogue.certifications.map((c) => [c.slug, c]));
  const vendors = new Map(catalogue.vendors.map((v) => [v.slug, v]));
  const nameOf = (slug: string) => certs.get(slug)?.name ?? slug;

  const unknown = new Set(unknownSlugs(plan, catalogue.certifications));
  const known: Plan = { items: plan.items.filter((i) => !unknown.has(i.slug)) };
  const items = sortPlan(known, catalogue.links);
  const warnings = new Map<string, PlanWarning[]>();
  for (const w of planWarnings(known, catalogue.links)) {
    warnings.set(w.slug, [...(warnings.get(w.slug) ?? []), w]);
  }
  const open = known.items.filter((i) => i.status !== "passed").length;
  const passed = known.items.length - open;

  const describeWarning = (w: PlanWarning): string => {
    const names = w.requires.map(nameOf);
    const list =
      names.length > 1 ? `one of ${names.join(", ")}` : (names[0] ?? "");
    return w.kind === "missing"
      ? `Requires ${list}, which is not in your plan.`
      : `Requires ${list}, scheduled later than this.`;
  };

  const onFile = async (file: File | undefined) => {
    setImportError(null);
    setPendingImport(null);
    if (!file) return;
    const result = importPlan(await file.text());
    if ("error" in result) {
      setImportError(result.error);
    } else if (plan.items.length > 0) {
      setPendingImport(result.plan);
    } else {
      api.replace(result.plan);
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="w-[400px] shrink-0 bg-[#161822] border-l border-[#252838] flex flex-col overflow-y-auto">
      <div className="p-5 border-b border-[#252838] relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close plan"
          className="absolute top-4 right-4 text-[#666] hover:text-white text-xl leading-none"
        >
          ×
        </button>
        <h2 className="text-lg font-semibold text-white">My plan</h2>
        <p className="mt-1 text-xs text-[#888]">
          {known.items.length === 0
            ? "Saved in this browser only."
            : `${open} to go · ${passed} passed · ${usd.format(
                planCost(known, catalogue.certifications)
              )} in exam fees left`}
        </p>
      </div>

      <div className="p-5 space-y-4 flex-1">
        {plan.items.length === 0 && (
          <p className="text-sm text-[#888] leading-relaxed">
            Your plan is empty. Select a certification on the map and choose
            &quot;Add to plan&quot;.
          </p>
        )}

        <ol className="space-y-2">
          {items.map((item) => {
            const cert = certs.get(item.slug);
            const color = vendors.get(cert?.vendor ?? "")?.color ?? FALLBACK_COLOR;
            return (
              <li key={item.slug} className="p-3 rounded-lg bg-[#1e2235] space-y-2">
                <div className="flex items-start gap-2">
                  <span
                    className="mt-1.5 w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: color }}
                  />
                  <button
                    type="button"
                    onClick={() => onSelect(item.slug)}
                    className={`flex-1 text-left text-sm hover:underline ${
                      item.status === "passed" ? "text-[#888]" : "text-[#e0e0e0]"
                    }`}
                  >
                    {nameOf(item.slug)}
                  </button>
                  <button
                    type="button"
                    onClick={() => api.remove(item.slug)}
                    aria-label={`Remove ${nameOf(item.slug)} from plan`}
                    className="text-[#666] hover:text-[#ef4444] leading-none"
                  >
                    ×
                  </button>
                </div>
                <div className="flex gap-2 pl-4">
                  <select
                    aria-label="Status"
                    value={item.status}
                    onChange={(e) =>
                      api.update(item.slug, { status: e.target.value as PlanStatus })
                    }
                    className="flex-1 bg-[#0f1117] border border-[#252838] rounded px-2 py-1 text-xs text-white capitalize"
                  >
                    {PLAN_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    aria-label="Target date"
                    value={item.targetDate ?? ""}
                    onChange={(e) =>
                      api.update(item.slug, { targetDate: e.target.value || null })
                    }
                    className="flex-1 bg-[#0f1117] border border-[#252838] rounded px-2 py-1 text-xs text-white [color-scheme:dark]"
                  />
                </div>
                {(warnings.get(item.slug) ?? []).map((w) => (
                  <p
                    key={`${w.kind}:${w.requires.join(",")}`}
                    className="pl-4 text-xs text-[#f59e0b]"
                  >
                    {describeWarning(w)}
                  </p>
                ))}
              </li>
            );
          })}
        </ol>

        {unknown.size > 0 && (
          <div>
            <h3 className="text-[11px] uppercase tracking-wider text-[#666] mb-1.5">
              No longer in the catalogue
            </h3>
            <ul className="space-y-1">
              {[...unknown].map((slug) => (
                <li
                  key={slug}
                  className="px-3 py-2 rounded-lg bg-[#1e2235] flex items-center gap-2 text-sm text-[#888]"
                >
                  <span className="flex-1 break-all">{slug}</span>
                  <button
                    type="button"
                    onClick={() => api.remove(slug)}
                    className="text-xs hover:text-[#ef4444]"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="p-5 border-t border-[#252838] space-y-2">
        <div className="flex gap-2">
          <button
            type="button"
            disabled={plan.items.length === 0}
            onClick={() => downloadPlan(plan)}
            className="flex-1 py-2 rounded-lg border border-[#252838] text-xs text-[#ccc] hover:border-[#3b82f6] hover:text-white disabled:opacity-40 disabled:hover:border-[#252838]"
          >
            Export
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex-1 py-2 rounded-lg border border-[#252838] text-xs text-[#ccc] hover:border-[#3b82f6] hover:text-white"
          >
            Import
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="Plan file to import"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
        </div>
        {importError && (
          <p role="alert" className="text-xs text-[#ef4444]">
            {importError}
          </p>
        )}
        {pendingImport && (
          <div className="p-3 rounded-lg bg-[#1e2235] text-xs text-[#ccc] space-y-2">
            <p>
              Replace your current plan ({plan.items.length} item
              {plan.items.length === 1 ? "" : "s"}) with the imported one (
              {pendingImport.items.length})?
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  api.replace(pendingImport);
                  setPendingImport(null);
                }}
                className="px-3 py-1 rounded bg-[#3b82f6] text-white"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="px-3 py-1 rounded border border-[#252838]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
        <p className="text-[11px] text-[#666]">
          The plan is stored in this browser. Use export and import to move it
          to another device.
        </p>
      </div>
    </div>
  );
}
