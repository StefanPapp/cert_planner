"use client";

import { useEffect, useRef } from "react";
import * as d3 from "d3";
import { FALLBACK_COLOR } from "@/lib/catalogue";
import { shortLabel } from "@/lib/map/label";
import {
  chainOf,
  colorKey,
  groupKey,
  hasFilters,
  matchesFilters,
  nodeOpacity,
  nodeRadius,
  type Filters,
  type GroupBy,
} from "@/lib/map/view";
import type { Plan, PlanStatus } from "@/lib/plan/plan";
import type { Catalogue, CertSummary, PrereqKind } from "@/lib/types";

interface SimNode extends d3.SimulationNodeDatum {
  cert: CertSummary;
  r: number;
  x: number;
  y: number;
}

interface SimLink {
  source: SimNode;
  target: SimNode;
  kind: PrereqKind;
}

interface Group {
  key: string;
  name: string;
  color: string;
  members: SimNode[];
}

/** Everything outside the catalogue that decides how the map looks. */
interface MapState {
  groupBy: GroupBy;
  filters: Filters;
  selected: string | null;
  plan: Plan;
}

const BG = "#0f1117";
const NODE_FILL = "#1e293b";
const LINK_COLOR = "#64748b";
const LINK_ACTIVE = "#e2e8f0";
const DIM_OPACITY = 0.12;
/** Width of the stroke that pads a cluster outline around its nodes. */
const HULL_PAD = 96;
const REGROUP_FIT_DELAY_MS = 900;
/** Space one node needs, including its label. */
const CELL = 96;

interface CertMapProps {
  catalogue: Catalogue | null;
  groupBy: GroupBy;
  filters: Filters;
  selected: string | null;
  plan: Plan;
  onSelect: (slug: string | null) => void;
}

export function CertMap({
  catalogue,
  groupBy,
  filters,
  selected,
  plan,
  onSelect,
}: CertMapProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const stateRef = useRef<MapState>({ groupBy, filters, selected, plan });
  const updateRef = useRef<(state: MapState) => void>(() => {});
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Grouping, filters, selection and plan restyle the existing graph; only a
  // new catalogue rebuilds it.
  useEffect(() => {
    stateRef.current = { groupBy, filters, selected, plan };
    updateRef.current(stateRef.current);
  }, [groupBy, filters, selected, plan]);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!catalogue || !svgEl) return;

    const vendors = new Map(catalogue.vendors.map((v) => [v.slug, v]));
    const roles = new Map(catalogue.roles.map((r) => [r.slug, r]));
    const describe = (dimension: GroupBy, key: string) => {
      const entry = dimension === "vendor" ? vendors.get(key) : roles.get(key);
      return { name: entry?.name ?? key, color: entry?.color ?? FALLBACK_COLOR };
    };
    /** Node colour comes from the dimension that is not used for grouping. */
    const nodeColor = (d: SimNode, by: GroupBy) =>
      describe(by === "vendor" ? "role" : "vendor", colorKey(d.cert, by)).color;

    const nodes: SimNode[] = catalogue.certifications.map((cert) => ({
      cert,
      r: nodeRadius(cert.level),
      x: 0,
      y: 0,
    }));
    const bySlug = new Map(nodes.map((n) => [n.cert.slug, n]));
    const links: SimLink[] = catalogue.links.flatMap((l) => {
      const source = bySlug.get(l.from);
      const target = bySlug.get(l.to);
      return source && target ? [{ source, target, kind: l.kind }] : [];
    });

    /** Clusters in catalogue order (vendors by name, roles by sort order). */
    const groupsFor = (by: GroupBy): Group[] => {
      const order = (by === "vendor" ? catalogue.vendors : catalogue.roles).map(
        (e) => e.slug
      );
      const members = new Map<string, SimNode[]>();
      for (const n of nodes) {
        const key = groupKey(n.cert, by);
        members.set(key, [...(members.get(key) ?? []), n]);
      }
      return [...members.keys()]
        .sort((a, b) => order.indexOf(a) - order.indexOf(b))
        .map((key) => ({ key, ...describe(by, key), members: members.get(key)! }));
    };

    /**
     * Cluster centres from a circle packing: every cluster gets a disc sized
     * by its member count, and the discs are packed into a landscape area
     * around the origin.
     */
    const anchorsFor = (groups: Group[]) => {
      const area = nodes.length * CELL * CELL * 2.2;
      const width = Math.sqrt(area * 1.6);
      const height = width / 1.6;
      const packed = d3
        .pack<{ key?: string; size?: number; children?: unknown[] }>()
        .size([width, height])
        .padding(HULL_PAD * 1.35)(
        d3
          .hierarchy<{ key?: string; size?: number; children?: unknown[] }>(
            {
              // +1 so that a cluster of one still has room for its label.
              children: groups.map((g) => ({ key: g.key, size: g.members.length + 1 })),
            },
            (d) => d.children as { key?: string; size?: number }[] | undefined
          )
          .sum((d) => d.size ?? 0)
      );
      return new Map(
        packed
          .leaves()
          .map((leaf) => [
            leaf.data.key ?? "",
            { x: leaf.x - width / 2, y: leaf.y - height / 2 },
          ])
      );
    };

    let current = stateRef.current;
    let groups = groupsFor(current.groupBy);
    let anchors = anchorsFor(groups);
    const anchorOf = (d: SimNode) =>
      anchors.get(groupKey(d.cert, current.groupBy)) ?? { x: 0, y: 0 };

    for (const n of nodes) {
      const a = anchorOf(n);
      n.x = a.x + (Math.random() - 0.5) * 80;
      n.y = a.y + (Math.random() - 0.5) * 80;
    }

    const svg = d3.select(svgEl);
    svg.selectAll("*").remove();

    const defs = svg.append("defs");
    for (const [id, color] of [
      ["arrow", LINK_COLOR],
      ["arrow-active", LINK_ACTIVE],
    ]) {
      defs
        .append("marker")
        .attr("id", id)
        .attr("viewBox", "0 -5 10 10")
        .attr("refX", 8)
        .attr("refY", 0)
        .attr("markerWidth", 6)
        .attr("markerHeight", 6)
        .attr("orient", "auto")
        .append("path")
        .attr("d", "M0,-4L9,0L0,4Z")
        .attr("fill", color);
    }

    const root = svg.append("g");
    const hullLayer = root.append("g").attr("pointer-events", "none");

    const linkSel = root
      .append("g")
      .selectAll<SVGLineElement, SimLink>("line")
      .data(links)
      .join("line")
      .attr("stroke-dasharray", (d) => (d.kind === "recommended" ? "5,4" : null));
    linkSel
      .append("title")
      .text((d) =>
        d.kind === "required"
          ? `${d.source.cert.name} is required for ${d.target.cert.name}`
          : `${d.source.cert.name} is a recommended step before ${d.target.cert.name}`
      );

    const nodeSel = root
      .append("g")
      .selectAll<SVGGElement, SimNode>("g")
      .data(nodes, (d) => d.cert.slug)
      .join("g")
      .style("cursor", "pointer")
      .attr("tabindex", 0)
      .attr("role", "button")
      .attr("aria-label", (d) => d.cert.name);

    nodeSel
      .append("circle")
      .attr("class", "plan-ring")
      .attr("r", (d) => d.r + 4.5)
      .attr("fill", "none")
      .attr("stroke", "#f8fafc")
      .attr("stroke-width", 1.5);

    nodeSel
      .append("circle")
      .attr("class", "body")
      .attr("r", (d) => d.r)
      .attr("stroke-width", 2)
      .attr("stroke-dasharray", (d) =>
        d.cert.status === "Retiring" ? "4,3" : d.cert.status === "Beta" ? "1,3" : null
      );

    nodeSel
      .append("circle")
      .attr("class", "dot")
      .attr("r", 3)
      .attr("pointer-events", "none");

    nodeSel
      .append("text")
      .attr("text-anchor", "middle")
      .attr("font-size", "11px")
      .attr("fill", "#cbd5e1")
      .attr("paint-order", "stroke")
      .attr("stroke", BG)
      .attr("stroke-width", 3)
      .attr("pointer-events", "none")
      .each(function (d) {
        const text = d3.select(this);
        shortLabel(d.cert.name).forEach((line, i) => {
          text
            .append("tspan")
            .attr("x", 0)
            .attr("y", d.r + 15 + i * 12)
            .text(line);
        });
      });

    nodeSel.append("title").text((d) => {
      const vendor = describe("vendor", d.cert.vendor).name;
      const code = d.cert.code ? ` · ${d.cert.code}` : "";
      return `${d.cert.name}\n${vendor} · ${d.cert.level}${code}`;
    });

    // Above the nodes, so a neighbouring cluster never hides a label.
    const groupLabelLayer = root.append("g").attr("pointer-events", "none");

    let hullSel = hullLayer.selectAll<SVGPathElement, Group>("path");
    let groupLabelSel = groupLabelLayer.selectAll<SVGTextElement, Group>("text");

    /** (Re)creates cluster outlines and labels and recolours the nodes. */
    const drawGroups = () => {
      hullSel = hullLayer
        .selectAll<SVGPathElement, Group>("path")
        .data(groups, (g) => g.key)
        .join("path")
        .attr("fill", (g) => g.color)
        .attr("stroke", (g) => g.color)
        .attr("stroke-width", HULL_PAD)
        .attr("stroke-linejoin", "round")
        .attr("stroke-linecap", "round")
        .attr("opacity", 0.07);
      groupLabelSel = groupLabelLayer
        .selectAll<SVGTextElement, Group>("text")
        .data(groups, (g) => g.key)
        .join("text")
        .attr("text-anchor", "middle")
        .attr("font-size", "15px")
        .attr("font-weight", 600)
        .attr("letter-spacing", "0.04em")
        .attr("fill", (g) => g.color)
        .attr("paint-order", "stroke")
        .attr("stroke", BG)
        .attr("stroke-width", 6)
        .text((g) => g.name);
    };

    let hovered: string | null = null;

    const restyle = () => {
      const focus = hovered ?? current.selected;
      const chain = focus !== null ? chainOf(focus, catalogue.links) : null;
      const status = new Map<string, PlanStatus>(
        current.plan.items.map((i) => [i.slug, i.status])
      );
      const filtered = hasFilters(current.filters);
      const opacity = (d: SimNode) =>
        nodeOpacity({
          inChain: chain ? chain.has(d.cert.slug) : null,
          matches: matchesFilters(d.cert, current.filters),
          filtered,
        });
      const linkActive = (d: SimLink) =>
        chain !== null && chain.has(d.source.cert.slug) && chain.has(d.target.cert.slug);

      nodeSel.attr("opacity", opacity);
      nodeSel
        .select<SVGCircleElement>(".body")
        .attr("stroke", (d) => nodeColor(d, current.groupBy))
        .attr("fill", (d) =>
          status.get(d.cert.slug) === "passed"
            ? nodeColor(d, current.groupBy)
            : NODE_FILL
        )
        .attr("filter", (d) =>
          d.cert.slug === current.selected
            ? `drop-shadow(0 0 8px ${nodeColor(d, current.groupBy)})`
            : null
        );
      nodeSel
        .select<SVGCircleElement>(".dot")
        .attr("fill", (d) =>
          status.get(d.cert.slug) === "passed" ? BG : nodeColor(d, current.groupBy)
        );
      nodeSel
        .select<SVGCircleElement>(".plan-ring")
        .attr("display", (d) => (status.has(d.cert.slug) ? null : "none"))
        .attr("stroke-dasharray", (d) =>
          status.get(d.cert.slug) === "planned" ? "3,2.5" : null
        );

      linkSel
        .attr("opacity", (d) => {
          if (chain) return linkActive(d) ? 1 : DIM_OPACITY;
          return opacity(d.source) === 1 && opacity(d.target) === 1 ? 0.75 : DIM_OPACITY;
        })
        .attr("stroke", (d) => (linkActive(d) ? LINK_ACTIVE : LINK_COLOR))
        .attr("stroke-width", (d) => (linkActive(d) ? 1.8 : 1.2))
        .attr("marker-end", (d) =>
          linkActive(d) ? "url(#arrow-active)" : "url(#arrow)"
        );
    };

    const render = () => {
      linkSel.each(function (d) {
        const dx = d.target.x - d.source.x;
        const dy = d.target.y - d.source.y;
        const dist = Math.hypot(dx, dy) || 1;
        const from = d.source.r + 2;
        const to = d.target.r + 7;
        d3.select(this)
          .attr("x1", d.source.x + (dx / dist) * from)
          .attr("y1", d.source.y + (dy / dist) * from)
          .attr("x2", d.target.x - (dx / dist) * to)
          .attr("y2", d.target.y - (dy / dist) * to);
      });
      nodeSel.attr("transform", (d) => `translate(${d.x},${d.y})`);

      // A thick round stroke around the convex hull pads the outline; with
      // one or two nodes the same stroke yields a disc or a capsule.
      hullSel.attr("d", (g) => {
        const points = g.members.map((n): [number, number] => [n.x, n.y]);
        const outline = (points.length > 2 && d3.polygonHull(points)) || points;
        return `M${outline.map((p) => p.join(",")).join("L")}Z`;
      });
      groupLabelSel
        .attr("x", (g) => d3.mean(g.members, (n) => n.x) ?? 0)
        .attr(
          "y",
          (g) => (d3.min(g.members, (n) => n.y - n.r) ?? 0) - HULL_PAD / 2 - 8
        );
    };

    const simulation = d3
      .forceSimulation(nodes)
      .force(
        "link",
        d3.forceLink<SimNode, SimLink>(links).distance(80).strength(0.03)
      )
      .force("charge", d3.forceManyBody().strength(-240))
      .force(
        "collide",
        d3.forceCollide<SimNode>().radius((d) => d.r + CELL / 2 - 10)
      )
      .force("x", d3.forceX<SimNode>((d) => anchorOf(d).x).strength(0.14))
      .force("y", d3.forceY<SimNode>((d) => anchorOf(d).y).strength(0.14))
      .on("tick", render);

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.15, 4])
      .on("zoom", (event) => root.attr("transform", event.transform.toString()));
    svg.call(zoom).on("dblclick.zoom", null);

    /** Zooms so that every cluster is visible below the header. */
    const fit = (durationMs: number) => {
      if (nodes.length === 0) return;
      const width = svgEl.clientWidth;
      const height = svgEl.clientHeight;
      const pad = HULL_PAD / 2 + 30;
      const top = 70;
      const minX = (d3.min(nodes, (n) => n.x) ?? 0) - pad;
      const maxX = (d3.max(nodes, (n) => n.x) ?? 0) + pad;
      const minY = (d3.min(nodes, (n) => n.y) ?? 0) - pad - 24;
      const maxY = (d3.max(nodes, (n) => n.y) ?? 0) + pad;
      const scale = Math.min(
        1.3,
        width / Math.max(maxX - minX, 1),
        (height - top) / Math.max(maxY - minY, 1)
      );
      const transform = d3.zoomIdentity
        .translate(width / 2, top + (height - top) / 2)
        .scale(scale)
        .translate(-(minX + maxX) / 2, -(minY + maxY) / 2);
      if (durationMs > 0) {
        svg.transition().duration(durationMs).call(zoom.transform, transform);
      } else {
        svg.call(zoom.transform, transform);
      }
    };

    let fitTimer: ReturnType<typeof setTimeout> | undefined;

    updateRef.current = (next) => {
      const regroup = next.groupBy !== current.groupBy;
      current = next;
      if (regroup) {
        groups = groupsFor(current.groupBy);
        anchors = anchorsFor(groups);
        drawGroups();
        // Re-setting the accessor makes the force pick up the new anchors.
        simulation.force("x", d3.forceX<SimNode>((d) => anchorOf(d).x).strength(0.14));
        simulation.force("y", d3.forceY<SimNode>((d) => anchorOf(d).y).strength(0.14));
        simulation.alpha(0.9).restart();
        clearTimeout(fitTimer);
        fitTimer = setTimeout(() => fit(600), REGROUP_FIT_DELAY_MS);
      }
      restyle();
      if (regroup) render();
    };

    const select = (slug: string | null) => onSelectRef.current(slug);
    nodeSel
      .on("mouseenter focus", (_event, d) => {
        hovered = d.cert.slug;
        restyle();
      })
      .on("mouseleave blur", () => {
        hovered = null;
        restyle();
      })
      .on("click", (event: MouseEvent, d) => {
        event.stopPropagation();
        select(d.cert.slug);
      })
      .on("keydown", (event: KeyboardEvent, d) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        select(d.cert.slug);
      });
    svg.on("click", () => select(null));

    nodeSel.call(
      d3
        .drag<SVGGElement, SimNode>()
        .on("start", (event, d) => {
          if (!event.active) simulation.alphaTarget(0.25).restart();
          d.fx = d.x;
          d.fy = d.y;
        })
        .on("drag", (event, d) => {
          d.fx = event.x;
          d.fy = event.y;
        })
        .on("end", (event, d) => {
          if (!event.active) simulation.alphaTarget(0);
          d.fx = null;
          d.fy = null;
        })
    );

    // Lay the graph out before the first paint so it appears settled.
    simulation.stop();
    simulation.tick(300);
    drawGroups();
    restyle();
    render();
    fit(0);
    simulation.alpha(0.03).restart();

    return () => {
      clearTimeout(fitTimer);
      simulation.stop();
      svg.interrupt();
      updateRef.current = () => {};
    };
  }, [catalogue]);

  return (
    <svg
      ref={svgRef}
      className="w-full h-full"
      style={{ background: BG }}
      role="group"
      aria-label="Certification map"
    />
  );
}
