"use client";

import { useEffect, useState, useMemo } from "react";
import { StatusBadge } from "./StatusBadge";

interface CommandItem {
  id: string;
  group: "Navigation" | "Trips" | "Vehicles" | "Drivers";
  title: string;
  subtitle: string;
  badge?: string;
  status?: string;
  onSelect: () => void;
}

export function CommandPalette({
  open,
  onClose,
  vehicles,
  drivers,
  trips,
  allowedTabs,
  onNavigateTab,
  onSelectVehicle,
  onSelectTrip,
  onSelectDriver,
}: {
  open: boolean;
  onClose: () => void;
  vehicles: any[];
  drivers: any[];
  trips: any[];
  allowedTabs: { id: string; label: string }[];
  onNavigateTab: (tab: string) => void;
  onSelectVehicle: (v: any) => void;
  onSelectTrip: (t: any) => void;
  onSelectDriver: (d: any) => void;
}) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
    }
  }, [open]);

  const items: CommandItem[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list: CommandItem[] = [];

    allowedTabs.forEach((tab) => {
      if (!q || tab.label.toLowerCase().includes(q) || tab.id.toLowerCase().includes(q)) {
        list.push({
          id: `nav-${tab.id}`,
          group: "Navigation",
          title: `Go to ${tab.label}`,
          subtitle: "Switch console workspace view",
          badge: "VIEW",
          onSelect: () => {
            onNavigateTab(tab.id);
            onClose();
          },
        });
      }
    });

    trips.forEach((t) => {
      const match =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.source.toLowerCase().includes(q) ||
        t.destination.toLowerCase().includes(q) ||
        (t.vehicle?.registrationNumber && t.vehicle.registrationNumber.toLowerCase().includes(q));
      if (match) {
        list.push({
          id: `trip-${t.id}`,
          group: "Trips",
          title: `${t.name} · ${t.source} → ${t.destination}`,
          subtitle: `${t.vehicle?.name || "Unassigned"} · Driver: ${t.driver?.name || "—"}`,
          status: t.state,
          onSelect: () => {
            onSelectTrip(t);
            onClose();
          },
        });
      }
    });

    vehicles.forEach((v) => {
      const match =
        !q ||
        v.name.toLowerCase().includes(q) ||
        v.registrationNumber.toLowerCase().includes(q) ||
        (v.region && v.region.toLowerCase().includes(q));
      if (match) {
        list.push({
          id: `veh-${v.id}`,
          group: "Vehicles",
          title: v.name,
          subtitle: `${v.registrationNumber} · ${v.region || "Global"} · ${v.maxLoadCapacity} kg`,
          status: v.status,
          onSelect: () => {
            onSelectVehicle(v);
            onClose();
          },
        });
      }
    });

    drivers.forEach((d) => {
      const match =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.licenseNumber.toLowerCase().includes(q);
      if (match) {
        list.push({
          id: `drv-${d.id}`,
          group: "Drivers",
          title: d.name,
          subtitle: `${d.licenseNumber} · ${d.licenseCategory || "Standard"}`,
          status: d.status,
          onSelect: () => {
            onSelectDriver(d);
            onClose();
          },
        });
      }
    });

    return list.slice(0, 14);
  }, [query, allowedTabs, trips, vehicles, drivers, onNavigateTab, onSelectTrip, onSelectVehicle, onSelectDriver, onClose]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
      } else if (e.key === "Enter" && items[activeIndex]) {
        e.preventDefault();
        items[activeIndex].onSelect();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, items, activeIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
      style={{ background: "var(--overlay-bg)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl overflow-hidden animate-scale-up"
        style={{
          background: "var(--bg-surface)",
          border: "1px solid var(--border-default)",
          boxShadow: "var(--modal-shadow)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-4 py-3 flex items-center gap-3"
          style={{ borderBottom: "1px solid var(--border-subtle)" }}
        >
          <svg className="w-4 h-4 shrink-0" style={{ color: "var(--text-muted)" }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search vehicles, plates (MH-46), trips (TRIP-00109), drivers, or views..."
            className="w-full text-sm bg-transparent outline-none"
            style={{ color: "var(--text-primary)" }}
          />
          <span
            className="font-mono text-[10px] px-1.5 py-0.5 rounded shrink-0"
            style={{ background: "var(--bg-elevated)", color: "var(--text-muted)", border: "1px solid var(--border-subtle)" }}
          >
            ESC
          </span>
        </div>

        <div className="max-h-[55vh] overflow-y-auto divide-y" style={{ borderColor: "var(--border-subtle)" }}>
          {items.length === 0 ? (
            <div className="py-10 text-center text-xs" style={{ color: "var(--text-muted)" }}>
              No matching records for &ldquo;{query}&rdquo;
            </div>
          ) : (
            items.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.onSelect}
                  className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                  style={{
                    background: isSelected ? "var(--bg-elevated)" : "transparent",
                    borderBottomColor: "var(--border-subtle)",
                  }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded font-semibold"
                        style={{
                          background: "var(--bg-muted)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {item.group}
                      </span>
                      <span className="text-xs font-semibold truncate" style={{ color: "var(--text-primary)" }}>
                        {item.title}
                      </span>
                    </div>
                    <div className="text-[11px] mt-0.5 truncate" style={{ color: "var(--text-muted)" }}>
                      {item.subtitle}
                    </div>
                  </div>
                  {item.status ? (
                    <StatusBadge status={item.status} />
                  ) : (
                    <span className="font-mono text-[10px]" style={{ color: "var(--accent)" }}>
                      Jump →
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
