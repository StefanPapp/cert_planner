"use client";

import { LEVELS } from "@/lib/catalogue";
import {
  DEFAULT_VIEW,
  matchesFilters,
  nodeRadius,
  type Filters,
  type GroupBy,
  type View,
} from "@/lib/map/view";
import type { Catalogue } from "@/lib/types";

interface FilterSidebarProps {
  catalogue: Catalogue | null;
  view: View;
  onChange: (view: View) => void;
}

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[11px] uppercase tracking-wider text-[#666] mb-2">
      {children}
    </h3>
  );
}

function Chip({
  label,
  count,
  active,
  onClick,
  swatch,
}: {
  label: string;
  count?: number;
  active: boolean;
  onClick: () => void;
  swatch: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`w-full flex items-center gap-2 px-2 py-1 rounded text-xs text-left transition-colors ${
        active
          ? "bg-[#252838] text-white"
          : "text-[#aaa] hover:bg-[#1e2235] hover:text-white"
      }`}
    >
      <span className="w-4 flex justify-center shrink-0">{swatch}</span>
      <span className="flex-1 min-w-0 truncate">{label}</span>
      {count !== undefined && <span className="text-[#666]">{count}</span>}
    </button>
  );
}

const Dot = ({ color }: { color: string }) => (
  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
);

export function FilterSidebar({ catalogue, view, onChange }: FilterSidebarProps) {
  const { filters, groupBy } = view;
  const certs = catalogue?.certifications ?? [];
  const setFilters = (patch: Partial<Filters>) =>
    onChange({ ...view, filters: { ...filters, ...patch } });
  const shown = certs.filter((c) => matchesFilters(c, filters)).length;
  const filtered =
    filters.vendors.length + filters.roles.length + filters.levels.length > 0 ||
    filters.q !== "";

  return (
    <aside className="w-[264px] shrink-0 bg-[#161822] border-r border-[#252838] flex flex-col overflow-y-auto">
      <div className="p-5 border-b border-[#252838]">
        <h1 className="text-lg font-semibold text-white">Cert Planner</h1>
        <p className="text-xs text-[#888] mt-1">
          Data and AI certifications.
          {catalogue &&
            (filtered
              ? ` Showing ${shown} of ${certs.length}.`
              : ` ${certs.length} certifications, ${catalogue.vendors.length} vendors.`)}
        </p>
      </div>

      <div className="p-5 space-y-5">
        <div>
          <SectionTitle>Group by</SectionTitle>
          <div className="grid grid-cols-2 rounded-lg bg-[#0f1117] p-1 text-xs">
            {(["vendor", "role"] as GroupBy[]).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={groupBy === option}
                onClick={() => onChange({ ...view, groupBy: option })}
                className={`py-1.5 rounded-md capitalize transition-colors ${
                  groupBy === option
                    ? "bg-[#3b82f6] text-white"
                    : "text-[#888] hover:text-white"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-[#666]">
            Node colour shows the {groupBy === "vendor" ? "role" : "vendor"}.
          </p>
        </div>

        <div>
          <label htmlFor="cert-search" className="sr-only">
            Search by name or exam code
          </label>
          <input
            id="cert-search"
            type="search"
            value={filters.q}
            maxLength={100}
            onChange={(e) => setFilters({ q: e.target.value })}
            placeholder="Search name or exam code"
            className="w-full bg-[#0f1117] border border-[#252838] rounded-lg px-3 py-2 text-xs text-white placeholder-[#666] focus:outline-none focus:border-[#3b82f6]"
          />
        </div>

        {catalogue && (
          <>
            <div>
              <SectionTitle>Vendor</SectionTitle>
              <div className="space-y-0.5">
                {catalogue.vendors.map((v) => (
                  <Chip
                    key={v.slug}
                    label={v.name}
                    count={certs.filter((c) => c.vendor === v.slug).length}
                    active={filters.vendors.includes(v.slug)}
                    onClick={() => setFilters({ vendors: toggle(filters.vendors, v.slug) })}
                    swatch={<Dot color={v.color} />}
                  />
                ))}
              </div>
            </div>

            <div>
              <SectionTitle>Role</SectionTitle>
              <div className="space-y-0.5">
                {catalogue.roles.map((r) => (
                  <Chip
                    key={r.slug}
                    label={r.name}
                    count={certs.filter((c) => c.roles.includes(r.slug)).length}
                    active={filters.roles.includes(r.slug)}
                    onClick={() => setFilters({ roles: toggle(filters.roles, r.slug) })}
                    swatch={<Dot color={r.color} />}
                  />
                ))}
              </div>
            </div>

            <div>
              <SectionTitle>Level</SectionTitle>
              <div className="space-y-0.5">
                {LEVELS.map((level) => (
                  <Chip
                    key={level}
                    label={level}
                    count={certs.filter((c) => c.level === level).length}
                    active={filters.levels.includes(level)}
                    onClick={() => setFilters({ levels: toggle(filters.levels, level) })}
                    swatch={
                      <span
                        className="rounded-full border border-[#888]"
                        style={{
                          width: nodeRadius(level),
                          height: nodeRadius(level),
                        }}
                      />
                    }
                  />
                ))}
              </div>
            </div>

            {filtered && (
              <button
                type="button"
                onClick={() => onChange({ ...view, filters: DEFAULT_VIEW.filters })}
                className="text-xs text-[#3b82f6] hover:underline"
              >
                Clear filters
              </button>
            )}
          </>
        )}

        <div className="pt-4 border-t border-[#252838] space-y-1.5 text-[11px] text-[#888]">
          <SectionTitle>Reading the map</SectionTitle>
          <p className="flex items-center gap-2">
            <svg width="26" height="6" aria-hidden="true">
              <line x1="0" y1="3" x2="26" y2="3" stroke="#94a3b8" strokeWidth="1.5" />
            </svg>
            Required first
          </p>
          <p className="flex items-center gap-2">
            <svg width="26" height="6" aria-hidden="true">
              <line
                x1="0"
                y1="3"
                x2="26"
                y2="3"
                stroke="#94a3b8"
                strokeWidth="1.5"
                strokeDasharray="5,4"
              />
            </svg>
            Recommended path
          </p>
          <p className="flex items-center gap-2">
            <span className="w-[26px] flex justify-center">
              <span className="w-3 h-3 rounded-full border border-white outline outline-1 outline-offset-2 outline-white/70" />
            </span>
            In your plan (filled: passed)
          </p>
          <p className="flex items-center gap-2">
            <span className="w-[26px] flex justify-center">
              <span className="w-3 h-3 rounded-full border border-dashed border-[#94a3b8]" />
            </span>
            Dashed: retiring. Dotted: beta
          </p>
        </div>
      </div>
    </aside>
  );
}
