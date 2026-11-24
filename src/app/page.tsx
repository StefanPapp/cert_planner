"use client";

import { useCallback, useEffect, useState } from "react";
import { CertMap } from "@/components/cert-map";
import { ChatPopover } from "@/components/chat-popover";
import { DetailPanel, DetailPlaceholder } from "@/components/detail-panel";
import { FaqModal } from "@/components/faq-modal";
import { FilterSidebar } from "@/components/filter-sidebar";
import { PlanPanel } from "@/components/plan-panel";
import { fetchCatalogue, fetchCertification } from "@/lib/api-client";
import { DEFAULT_VIEW, parseView, serializeView, type View } from "@/lib/map/view";
import { usePlan } from "@/lib/plan/use-plan";
import type { Catalogue, CertDetail } from "@/lib/types";

export default function Home() {
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [view, setView] = useState<View>(DEFAULT_VIEW);
  const [detail, setDetail] = useState<CertDetail | null>(null);
  /** Slug whose detail request failed, and a counter that triggers a retry. */
  const [detailFailed, setDetailFailed] = useState<string | null>(null);
  const [detailAttempt, setDetailAttempt] = useState(0);
  const [planOpen, setPlanOpen] = useState(false);
  const plan = usePlan();

  useEffect(() => {
    let cancelled = false;
    fetchCatalogue().then((data) => {
      if (cancelled) return;
      setLoadFailed(data === null);
      if (!data) return;
      setCatalogue(data);
      // The URL can only be read once the catalogue says which values exist.
      setView(parseView(new URLSearchParams(window.location.search), data));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep the view in the URL so it can be bookmarked and shared.
  useEffect(() => {
    if (!catalogue) return;
    const query = serializeView(view);
    const url = `${window.location.pathname}${query ? `?${query}` : ""}`;
    window.history.replaceState(null, "", url);
  }, [catalogue, view]);

  const selected = view.selected;
  useEffect(() => {
    if (selected === null) return;
    let cancelled = false;
    fetchCertification(selected).then((data) => {
      if (cancelled) return;
      setDetail(data);
      setDetailFailed(data === null ? selected : null);
    });
    return () => {
      cancelled = true;
    };
  }, [selected, detailAttempt]);

  const select = useCallback(
    (slug: string | null) => setView((v) => ({ ...v, selected: slug })),
    []
  );
  const closeDetail = useCallback(() => select(null), [select]);

  const visibleDetail = selected !== null && detail?.slug === selected ? detail : null;
  const selectedSummary =
    selected !== null
      ? catalogue?.certifications.find((c) => c.slug === selected)
      : undefined;
  const planCount = plan.plan.items.length;

  return (
    <div className="flex h-screen">
      <FilterSidebar catalogue={catalogue} view={view} onChange={setView} />

      <div className="flex-1 relative min-w-0">
        <CertMap
          catalogue={catalogue}
          groupBy={view.groupBy}
          filters={view.filters}
          selected={selected}
          plan={plan.plan}
          onSelect={select}
        />

        <p className="absolute top-5 left-5 text-xs text-[#666] pointer-events-none">
          Click a certification for details. Scroll to zoom, drag to pan.
        </p>

        {loadFailed && !catalogue && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p role="alert" className="text-sm text-[#ef4444] max-w-sm text-center">
              Could not load the catalogue. Check DATABASE_URL and the server logs.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setPlanOpen((open) => !open || selected !== null);
            select(null);
          }}
          aria-pressed={planOpen && selected === null}
          className="absolute top-5 right-16 z-20 h-8 px-3 rounded-full bg-[#252838]/80 border border-[#252838] text-xs text-[#ccc] hover:text-white hover:border-[#3b82f6] transition-colors"
        >
          My plan{planCount > 0 ? ` (${planCount})` : ""}
        </button>
        <FaqModal />
        <ChatPopover />
      </div>

      {catalogue && visibleDetail && (
        <DetailPanel
          certification={visibleDetail}
          catalogue={catalogue}
          plan={plan}
          onClose={closeDetail}
          onSelect={select}
        />
      )}
      {selectedSummary && !visibleDetail && (
        <DetailPlaceholder
          name={selectedSummary.name}
          failed={detailFailed === selected}
          onRetry={() => {
            setDetailFailed(null);
            setDetailAttempt((n) => n + 1);
          }}
          onClose={closeDetail}
        />
      )}
      {catalogue && selected === null && planOpen && (
        <PlanPanel
          catalogue={catalogue}
          plan={plan}
          onClose={() => setPlanOpen(false)}
          onSelect={select}
        />
      )}
    </div>
  );
}
