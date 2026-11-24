"use client";

import { FALLBACK_COLOR, RESOURCE_KINDS } from "@/lib/catalogue";
import { PLAN_STATUSES, type PlanItem, type PlanStatus } from "@/lib/plan/plan";
import type { PlanApi } from "@/lib/plan/use-plan";
import type { Catalogue, CertDetail, CertRef, ResourceKind } from "@/lib/types";

/** Only http(s) URLs are rendered as links; anything else is shown as text. */
export function safeHref(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

const KIND_TITLES: Record<ResourceKind, string> = {
  "exam guide": "Exam guide",
  "learning path": "Learning paths",
  course: "Courses",
  "practice exam": "Practice exams",
  docs: "Documentation",
  book: "Books",
};

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      });
}

function formatDuration(months: number): string {
  if (months % 12 !== 0) return `${months} months`;
  const years = months / 12;
  return `${years} year${years === 1 ? "" : "s"}`;
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[11px] uppercase tracking-wider text-[#666] mb-1.5">
      {children}
    </h3>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <Label>{label}</Label>
      <p className="text-sm text-[#ccc]">{value}</p>
    </div>
  );
}

function Pill({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <span
      className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium"
      style={{ backgroundColor: `${color}22`, color }}
    >
      {children}
    </span>
  );
}

function ExternalLink({ url, children }: { url: string; children: React.ReactNode }) {
  const href = safeHref(url);
  if (!href) return <span className="text-sm text-[#888] break-all">{children}</span>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-sm text-[#60a5fa] hover:underline break-words"
    >
      {children}
    </a>
  );
}

/** Splits prerequisites into standalone ones and "one of" groups. */
function groupRefs(refs: CertRef[]): { label: string; refs: CertRef[] }[] {
  const groups = new Map<string, CertRef[]>();
  for (const ref of refs) {
    const key =
      ref.kind === "recommended"
        ? "Recommended path"
        : ref.altGroup === null
          ? "Required"
          : `Required: one of (group ${ref.altGroup})`;
    groups.set(key, [...(groups.get(key) ?? []), ref]);
  }
  return [...groups.entries()].map(([label, list]) => ({
    label: label.replace(/ \(group \d+\)$/, ""),
    refs: list,
  }));
}

function RefList({
  refs,
  catalogue,
  onSelect,
}: {
  refs: CertRef[];
  catalogue: Catalogue;
  onSelect: (slug: string) => void;
}) {
  return (
    <ul className="space-y-1">
      {refs.map((ref) => {
        const vendor = catalogue.vendors.find((v) => v.slug === ref.vendor);
        return (
          <li key={ref.slug}>
            <button
              type="button"
              onClick={() => onSelect(ref.slug)}
              className="w-full text-left px-3 py-2 rounded-lg bg-[#1e2235] hover:bg-[#252838] flex items-center gap-2"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: vendor?.color ?? FALLBACK_COLOR }}
              />
              <span className="text-sm text-[#ccc]">{ref.name}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function PlanControl({
  slug,
  item,
  plan,
}: {
  slug: string;
  item: PlanItem | undefined;
  plan: PlanApi;
}) {
  if (!item) {
    return (
      <button
        type="button"
        onClick={() => plan.add(slug)}
        className="w-full py-2 rounded-lg bg-[#3b82f6] hover:bg-[#2563eb] text-white text-sm font-medium transition-colors"
      >
        + Add to plan
      </button>
    );
  }
  return (
    <div className="p-3 rounded-lg bg-[#1e2235] space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-[#888]">In your plan</span>
        <button
          type="button"
          onClick={() => plan.remove(slug)}
          className="text-xs text-[#888] hover:text-[#ef4444]"
        >
          Remove
        </button>
      </div>
      <div className="flex gap-2">
        <label className="flex-1 text-[11px] text-[#666]">
          Status
          <select
            value={item.status}
            onChange={(e) => plan.update(slug, { status: e.target.value as PlanStatus })}
            className="mt-1 w-full bg-[#0f1117] border border-[#252838] rounded px-2 py-1.5 text-xs text-white capitalize"
          >
            {PLAN_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className="flex-1 text-[11px] text-[#666]">
          Target date
          <input
            type="date"
            value={item.targetDate ?? ""}
            onChange={(e) => plan.update(slug, { targetDate: e.target.value || null })}
            className="mt-1 w-full bg-[#0f1117] border border-[#252838] rounded px-2 py-1.5 text-xs text-white [color-scheme:dark]"
          />
        </label>
      </div>
    </div>
  );
}

interface DetailPanelProps {
  certification: CertDetail;
  catalogue: Catalogue;
  plan: PlanApi;
  onClose: () => void;
  onSelect: (slug: string) => void;
}

export function DetailPanel({
  certification: c,
  catalogue,
  plan,
  onClose,
  onSelect,
}: DetailPanelProps) {
  const vendor = catalogue.vendors.find((v) => v.slug === c.vendor);
  const vendorColor = vendor?.color ?? FALLBACK_COLOR;
  const roles = c.roles.flatMap((slug) => catalogue.roles.find((r) => r.slug === slug) ?? []);
  const item = plan.plan.items.find((i) => i.slug === c.slug);
  const resourceGroups = RESOURCE_KINDS.map((kind) => ({
    kind,
    resources: c.resources.filter((r) => r.kind === kind),
  })).filter((g) => g.resources.length > 0);

  return (
    <div className="w-[400px] shrink-0 bg-[#161822] border-l border-[#252838] flex flex-col overflow-y-auto">
      <div className="p-5 border-b border-[#252838] relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="absolute top-4 right-4 text-[#666] hover:text-white text-xl leading-none"
        >
          ×
        </button>
        <p className="text-xs font-medium" style={{ color: vendorColor }}>
          {vendor?.name ?? c.vendor}
          {c.code && <span className="text-[#888]"> · {c.code}</span>}
        </p>
        <h2 className="mt-1 text-lg font-semibold text-white pr-8 break-words">
          {c.name}
        </h2>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <Pill color="#e2e8f0">{c.level}</Pill>
          {roles.map((r) => (
            <Pill key={r.slug} color={r.color}>
              {r.name}
            </Pill>
          ))}
          {c.status === "Beta" && <Pill color="#3b82f6">Beta</Pill>}
          {c.status === "Retiring" && (
            <Pill color="#f59e0b">
              Retiring{c.retirementDate ? ` ${formatDate(c.retirementDate)}` : ""}
            </Pill>
          )}
        </div>
      </div>

      <div className="p-5 space-y-5">
        <PlanControl slug={c.slug} item={item} plan={plan} />

        <p className="text-sm text-[#ccc] leading-relaxed">{c.description}</p>

        <div className="grid grid-cols-3 gap-4">
          <Fact
            label="Price"
            value={c.priceUsd === null ? "Not published" : usd.format(c.priceUsd)}
          />
          <Fact
            label="Duration"
            value={c.durationMinutes === null ? "Not published" : `${c.durationMinutes} min`}
          />
          <Fact
            label="Valid for"
            value={c.validityMonths === null ? "Not stated" : formatDuration(c.validityMonths)}
          />
        </div>

        <div>
          <ExternalLink url={c.examUrl}>Official certification page ↗</ExternalLink>
        </div>

        {c.prerequisites.length > 0 && (
          <div className="space-y-3">
            {groupRefs(c.prerequisites).map((group) => (
              <div key={group.label}>
                <Label>{group.label}</Label>
                <RefList refs={group.refs} catalogue={catalogue} onSelect={onSelect} />
              </div>
            ))}
          </div>
        )}

        {c.leadsTo.length > 0 && (
          <div>
            <Label>Leads to</Label>
            <RefList refs={c.leadsTo} catalogue={catalogue} onSelect={onSelect} />
          </div>
        )}

        <div>
          <h3 className="text-sm font-semibold text-white mb-3">Training material</h3>
          <div className="space-y-4">
            {resourceGroups.map((group) => (
              <div key={group.kind}>
                <Label>{KIND_TITLES[group.kind]}</Label>
                <ul className="space-y-2">
                  {group.resources.map((r) => (
                    <li key={r.url}>
                      <ExternalLink url={r.url}>{r.title}</ExternalLink>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#888]">
                        {r.provider && <span>{r.provider}</span>}
                        {r.isOfficial && (
                          <span className="px-1.5 rounded bg-[#10b981]/15 text-[#34d399]">
                            official
                          </span>
                        )}
                        {r.isFree && (
                          <span className="px-1.5 rounded bg-[#3b82f6]/15 text-[#60a5fa]">
                            free
                          </span>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {c.notes && (
          <div>
            <Label>Notes</Label>
            <p className="text-sm text-[#aaa] leading-relaxed">{c.notes}</p>
          </div>
        )}

        <p className="text-[11px] text-[#666]">
          Checked against the vendor&apos;s site on {formatDate(c.lastVerified)}. Prices
          are USD list prices and vary by country.
        </p>
      </div>
    </div>
  );
}

interface DetailPlaceholderProps {
  /** Name from the catalogue, shown while the detail is on its way. */
  name: string;
  failed: boolean;
  onRetry: () => void;
  onClose: () => void;
}

/** Stands in for the detail panel while its data loads, or when that failed. */
export function DetailPlaceholder({
  name,
  failed,
  onRetry,
  onClose,
}: DetailPlaceholderProps) {
  return (
    <div className="w-[400px] shrink-0 bg-[#161822] border-l border-[#252838] flex flex-col">
      <div className="p-5 border-b border-[#252838] relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="absolute top-4 right-4 text-[#666] hover:text-white text-xl leading-none"
        >
          ×
        </button>
        <h2 className="text-lg font-semibold text-white pr-8 break-words">{name}</h2>
      </div>
      <div className="p-5">
        {failed ? (
          <div role="alert" className="space-y-3">
            <p className="text-sm text-[#ef4444]">
              The details could not be loaded.
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="px-3 py-1.5 rounded-lg border border-[#252838] text-xs text-[#ccc] hover:border-[#3b82f6] hover:text-white"
            >
              Try again
            </button>
          </div>
        ) : (
          <p className="text-sm text-[#888]">Loading…</p>
        )}
      </div>
    </div>
  );
}
