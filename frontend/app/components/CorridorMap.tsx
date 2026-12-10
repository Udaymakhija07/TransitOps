"use client";

import { useState, useMemo } from "react";
import { formatNumber } from "../lib/api";
import { StatusBadge } from "./StatusBadge";

interface HubCoord {
  id: string;
  label: string;
  x: number;
  y: number;
  keywords: string[];
  region: string;
}

const HUBS: HubCoord[] = [
  { id: "del", label: "Delhi NCR",  x: 245, y: 105, keywords: ["delhi", "okhla", "tughlakabad", "gurugram", "manesar", "noida", "ludhiana"], region: "North" },
  { id: "jai", label: "Jaipur",     x: 205, y: 145, keywords: ["jaipur", "sitapura", "agra"], region: "North" },
  { id: "kan", label: "Kanpur",     x: 325, y: 148, keywords: ["kanpur", "panki"], region: "North" },
  { id: "ahm", label: "Ahmedabad",  x: 138, y: 205, keywords: ["ahmedabad", "sanand"], region: "West" },
  { id: "nas", label: "Nashik",     x: 182, y: 242, keywords: ["nashik", "ambad", "aurangabad", "waluj"], region: "West" },
  { id: "bom", label: "Mumbai JNPT",x: 148, y: 268, keywords: ["mumbai", "jnpt", "bhiwandi", "taloja", "vashi", "andheri", "thane"], region: "West" },
  { id: "pun", label: "Pune",       x: 175, y: 288, keywords: ["pune", "chakan", "ranjangaon"], region: "West" },
  { id: "kol", label: "Kolkata",    x: 472, y: 198, keywords: ["kolkata", "dankuni", "haldia", "howrah", "durgapur"], region: "East" },
  { id: "blr", label: "Bengaluru",  x: 252, y: 342, keywords: ["bengaluru", "whitefield", "peenya", "bommasandra", "hosur"], region: "South" },
  { id: "mys", label: "Mysuru",     x: 222, y: 365, keywords: ["mysuru", "hebbal", "coimbatore"], region: "South" },
  { id: "maa", label: "Chennai",    x: 318, y: 344, keywords: ["chennai", "ennore", "sriperumbudur"], region: "South" },
];

// Simplified India territorial silhouette path (stylized cartographic SVG polygon)
const INDIA_OUTLINE =
  "M 218 28 L 260 40 L 278 72 L 320 96 L 380 128 L 448 136 L 500 120 L 552 138 L 538 175 L 495 190 L 478 220 L 420 245 L 368 292 L 330 345 L 288 398 L 245 408 L 210 368 L 182 325 L 152 275 L 136 232 L 100 210 L 116 172 L 158 145 L 188 102 L 200 58 Z";

function findHub(locationName: string): HubCoord | null {
  const lower = (locationName || "").toLowerCase();
  for (const h of HUBS) {
    if (h.keywords.some((k) => lower.includes(k))) return h;
  }
  return null;
}

export function CorridorMap({
  trips,
  onSelectTrip,
}: {
  trips: any[];
  onSelectTrip: (trip: any) => void;
}) {
  const [mode, setMode] = useState<"active" | "all">("active");
  const [hoveredTripId, setHoveredTripId] = useState<number | null>(null);
  const [selectedTripId, setSelectedTripId] = useState<number | null>(null);

  const mappedTrips = useMemo(() => {
    return trips
      .filter((t) => (mode === "active" ? t.state === "dispatched" : t.state === "dispatched" || t.state === "draft" || t.state === "completed"))
      .map((t) => {
        const from = findHub(t.source) || HUBS[5];
        const to = findHub(t.destination) || HUBS[6];
        // Avoid identical coord overlap by nudging slightly if both hit Mumbai metro
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const endX = Math.abs(dx) < 6 && Math.abs(dy) < 6 ? to.x + 18 : to.x;
        const endY = Math.abs(dx) < 6 && Math.abs(dy) < 6 ? to.y - 14 : to.y;
        const midX = (from.x + endX) / 2 - (endY - from.y) * 0.16;
        const midY = (from.y + endY) / 2 + (endX - from.x) * 0.12;
        return { trip: t, from, to: { ...to, x: endX, y: endY }, midX, midY };
      });
  }, [trips, mode]);

  const activeRoutes = mappedTrips.filter((m) => m.trip.state === "dispatched");
  const focused =
    mappedTrips.find((m) => m.trip.id === (hoveredTripId || selectedTripId)) ||
    activeRoutes[0] ||
    mappedTrips[0];

  return (
    <div className="ops-card p-5 flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
              Corridor Dispatch Topology
            </h3>
            <span
              className="font-mono text-[10px] px-1.5 py-0.5 rounded font-semibold"
              style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
            >
              {activeRoutes.length} EN ROUTE
            </span>
          </div>
          <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
            Click any corridor arc to inspect live manifest & axle load
          </p>
        </div>

        <div
          className="flex items-center gap-1 p-0.5 rounded-lg"
          style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}
        >
          {(
            [
              { id: "active", label: "Active Only" },
              { id: "all", label: "All Network" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMode(tab.id)}
              className="px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer"
              style={{
                background: mode === tab.id ? "var(--bg-surface)" : "transparent",
                color: mode === tab.id ? "var(--text-primary)" : "var(--text-muted)",
                border: "none",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Cartography Canvas */}
      <div
        className="relative rounded-lg overflow-hidden"
        style={{
          background: "var(--bg-elevated)",
          border: "1px solid var(--border-subtle)",
        }}
      >
        <svg viewBox="40 10 560 415" className="w-full h-[270px] sm:h-[300px] select-none">
          <defs>
            <pattern id="map-dots" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="0.8" fill="var(--border-default)" />
            </pattern>
          </defs>
          <rect width="640" height="440" fill="url(#map-dots)" />

          {/* Stylized India landmass silhouette */}
          <path
            d={INDIA_OUTLINE}
            fill="var(--bg-surface)"
            stroke="var(--border-default)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Corridor Arcs */}
          {mappedTrips.map(({ trip, from, to, midX, midY }) => {
            const isDispatched = trip.state === "dispatched";
            const isDraft = trip.state === "draft";
            const isFocused = focused?.trip.id === trip.id;
            const strokeColor = isDispatched
              ? "var(--accent)"
              : isDraft
              ? "var(--status-info)"
              : "var(--border-strong)";

            return (
              <g
                key={trip.id}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredTripId(trip.id)}
                onMouseLeave={() => setHoveredTripId(null)}
                onClick={() => {
                  setSelectedTripId(trip.id);
                  onSelectTrip(trip);
                }}
              >
                {/* Wider invisible hit target */}
                <path
                  d={`M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`}
                  fill="none"
                  stroke="transparent"
                  strokeWidth="12"
                />
                <path
                  d={`M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={isFocused ? 2.6 : isDispatched ? 1.8 : 1.1}
                  strokeDasharray={isDispatched ? "5 4" : isDraft ? "2 3" : undefined}
                  opacity={isFocused ? 1 : isDispatched ? 0.8 : 0.45}
                />
                {/* Mid-route truck marker for active trips */}
                {isDispatched && (
                  <circle
                    cx={(from.x + 2 * midX + to.x) / 4}
                    cy={(from.y + 2 * midY + to.y) / 4}
                    r={isFocused ? 5.5 : 4}
                    fill="var(--accent)"
                    stroke="var(--bg-surface)"
                    strokeWidth="1.5"
                  />
                )}
              </g>
            );
          })}

          {/* Freight Hub Nodes */}
          {HUBS.map((hub) => {
            const isHighlighted =
              focused && (focused.from.id === hub.id || focused.to.id === hub.id);
            return (
              <g key={hub.id}>
                <circle
                  cx={hub.x}
                  cy={hub.y}
                  r={isHighlighted ? 5 : 3.5}
                  fill={isHighlighted ? "var(--accent)" : "var(--text-primary)"}
                  stroke="var(--bg-surface)"
                  strokeWidth="1.5"
                />
                <text
                  x={hub.x + 7}
                  y={hub.y + 3}
                  fontSize="9.5"
                  fontWeight={isHighlighted ? "700" : "500"}
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fill={isHighlighted ? "var(--text-primary)" : "var(--text-muted)"}
                >
                  {hub.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected / Active Corridor Strip */}
      {focused ? (
        <div
          className="mt-3 p-3 rounded-lg flex flex-wrap items-center justify-between gap-3"
          style={{
            background: "var(--bg-elevated)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-bold" style={{ color: "var(--text-primary)" }}>
                {focused.trip.name}
              </span>
              <StatusBadge status={focused.trip.state} />
              {focused.trip.vehicle?.registrationNumber && (
                <span className="plate-chip">{focused.trip.vehicle.registrationNumber}</span>
              )}
            </div>
            <div className="text-xs mt-1 truncate" style={{ color: "var(--text-secondary)" }}>
              {focused.trip.source} → {focused.trip.destination} ·{" "}
              <span className="font-mono">{formatNumber(focused.trip.cargoWeight)} kg</span> ·{" "}
              <span>Driver: {focused.trip.driver?.name || "—"}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectTrip(focused.trip)}
            className="px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer shrink-0"
            style={{
              background: "var(--bg-surface)",
              color: "var(--accent)",
              border: "1px solid var(--border-default)",
            }}
          >
            Inspect Manifest →
          </button>
        </div>
      ) : (
        <div className="mt-3 text-xs text-center py-2" style={{ color: "var(--text-muted)" }}>
          No active corridors currently plotted.
        </div>
      )}
    </div>
  );
}
