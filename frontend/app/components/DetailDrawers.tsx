"use client";

import { useState } from "react";
import { StatusBadge } from "./StatusBadge";
import { daysUntil, formatCurrency, formatNumber, getInitials } from "../lib/api";

function DrawerShell({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      style={{ background: "var(--overlay-bg)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg h-full flex flex-col overflow-hidden animate-fade-in"
        style={{
          background: "var(--bg-surface)",
          borderLeft: "1px solid var(--border-default)",
          boxShadow: "var(--modal-shadow)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-6 py-4 flex items-start justify-between gap-4 shrink-0"
          style={{ borderBottom: "1px solid var(--border-subtle)" }}
        >
          <div className="min-w-0">
            <h2 className="text-base font-bold truncate" style={{ color: "var(--text-primary)" }}>
              {title}
            </h2>
            {subtitle && (
              <p className="text-xs mt-0.5 truncate" style={{ color: "var(--text-muted)" }}>
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md cursor-pointer shrink-0"
            style={{
              background: "var(--bg-elevated)",
              color: "var(--text-muted)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">{children}</div>
      </div>
    </div>
  );
}

/* ============================================================
   1. VEHICLE DOSSIER DRAWER
   ============================================================ */
export function VehicleDrawer({
  vehicle,
  onClose,
  trips,
  maintenanceLogs,
  fuelLogs,
  expenses,
  isFinancialRole,
  canChangeStatus,
  onUpdateStatus,
}: {
  vehicle: any | null;
  onClose: () => void;
  trips: any[];
  maintenanceLogs: any[];
  fuelLogs: any[];
  expenses: any[];
  isFinancialRole: boolean;
  canChangeStatus: boolean;
  onUpdateStatus: (id: number, status: string) => void;
}) {
  const [subTab, setSubTab] = useState<"trips" | "maint" | "costs">("trips");
  if (!vehicle) return null;

  const vTrips = trips.filter((t) => t.vehicleId === vehicle.id || t.vehicle?.id === vehicle.id);
  const vMaint = maintenanceLogs.filter((m) => m.vehicleId === vehicle.id);
  const vFuel = fuelLogs.filter((f) => f.vehicleId === vehicle.id);
  const vExp = expenses.filter((e) => e.vehicleId === vehicle.id);

  const netMargin = (vehicle.revenue || 0) - (vehicle.total_operational_cost || 0);

  return (
    <DrawerShell
      open={!!vehicle}
      onClose={onClose}
      title={vehicle.name}
      subtitle={`${vehicle.registrationNumber} · ${vehicle.region || "Global"}`}
    >
      {/* Top Status & Plate Strip */}
      <div
        className="p-4 rounded-lg flex flex-wrap items-center justify-between gap-3"
        style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}
      >
        <div className="flex items-center gap-2.5">
          <span className="plate-chip">{vehicle.registrationNumber}</span>
          <StatusBadge status={vehicle.status} />
        </div>
        {canChangeStatus && vehicle.status !== "on_trip" && (
          <div className="flex items-center gap-1.5">
            {(["available", "in_shop", "retired"] as const).map((st) => (
              <button
                key={st}
                type="button"
                disabled={vehicle.status === st}
                onClick={() => onUpdateStatus(vehicle.id, st)}
                className="px-2 py-1 rounded text-[11px] font-semibold capitalize cursor-pointer"
                style={{
                  background: vehicle.status === st ? "var(--bg-surface)" : "transparent",
                  color: vehicle.status === st ? "var(--text-primary)" : "var(--text-muted)",
                  border: "1px solid var(--border-default)",
                  opacity: vehicle.status === st ? 1 : 0.85,
                }}
              >
                {st.replace("_", " ")}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Technical Specs Grid */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: "Vehicle Class", val: vehicle.vehicleType.toUpperCase() },
          { label: "Max Axle Payload", val: `${formatNumber(vehicle.maxLoadCapacity)} kg` },
          { label: "Current Odometer", val: `${formatNumber(vehicle.odometer)} km` },
          { label: "Operating Corridor", val: vehicle.region || "Global" },
        ].map((item) => (
          <div
            key={item.label}
            className="p-3 rounded-lg"
            style={{ border: "1px solid var(--border-subtle)" }}
          >
            <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              {item.label}
            </div>
            <div className="font-mono text-sm font-bold mt-1" style={{ color: "var(--text-primary)" }}>
              {item.val}
            </div>
          </div>
        ))}
      </div>

      {/* Unit Economics P&L */}
      {isFinancialRole && (
        <div className="rounded-lg overflow-hidden" style={{ border: "1px solid var(--border-subtle)" }}>
          <div className="px-4 py-2.5 text-xs font-bold" style={{ background: "var(--bg-elevated)", borderBottom: "1px solid var(--border-subtle)" }}>
            Unit Economics & Asset P&L
          </div>
          <div className="p-4 space-y-2.5 text-xs">
            {[
              { label: "Asset Acquisition Cost", val: formatCurrency(vehicle.acquisitionCost) },
              { label: "Gross Corridor Revenue", val: formatCurrency(vehicle.revenue) },
              { label: "Fuel Expenditure", val: formatCurrency(vehicle.total_fuel_cost), negative: true },
              { label: "Maintenance & Shop Orders", val: formatCurrency(vehicle.total_maintenance_cost), negative: true },
              { label: "Tolls, Permits & Other", val: formatCurrency(vehicle.total_other_cost), negative: true },
            ].map((row) => (
              <div key={row.label} className="flex justify-between items-center">
                <span style={{ color: "var(--text-secondary)" }}>{row.label}</span>
                <span className="font-mono font-semibold tabular-nums" style={{ color: row.negative ? "var(--text-secondary)" : "var(--text-primary)" }}>
                  {row.negative ? `-${row.val}` : row.val}
                </span>
              </div>
            ))}
            <div className="pt-2.5 mt-2.5 flex justify-between items-center font-bold" style={{ borderTop: "1px solid var(--border-subtle)" }}>
              <span>Net Contribution (ROI {(vehicle.roi || 0).toFixed(1)}%)</span>
              <span className="font-mono tabular-nums" style={{ color: netMargin >= 0 ? "var(--status-success)" : "var(--status-danger)" }}>
                {formatCurrency(netMargin)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* History Sub-tabs */}
      <div>
        <div className="flex gap-2 mb-3 pb-2" style={{ borderBottom: "1px solid var(--border-subtle)" }}>
          {[
            { id: "trips", label: `Trips (${vTrips.length})` },
            { id: "maint", label: `Service (${vMaint.length})` },
            ...(isFinancialRole ? [{ id: "costs", label: `Fuel & Exp (${vFuel.length + vExp.length})` }] : []),
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as any)}
              className="px-2.5 py-1 rounded text-xs font-semibold cursor-pointer"
              style={{
                background: subTab === tab.id ? "var(--bg-elevated)" : "transparent",
                color: subTab === tab.id ? "var(--text-primary)" : "var(--text-muted)",
                border: "none",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {subTab === "trips" && (
          <div className="space-y-2">
            {vTrips.length === 0 ? (
              <p className="text-xs py-4 text-center" style={{ color: "var(--text-muted)" }}>No trips assigned to this unit yet.</p>
            ) : (
              vTrips.map((t) => (
                <div key={t.id} className="p-3 rounded-lg flex items-center justify-between gap-2" style={{ border: "1px solid var(--border-subtle)" }}>
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold">{t.name}</div>
                    <div className="text-xs truncate" style={{ color: "var(--text-secondary)" }}>{t.source} → {t.destination}</div>
                    <div className="font-mono text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                      {formatNumber(t.cargoWeight)} kg · {t.actualDistance || t.plannedDistance} km
                    </div>
                  </div>
                  <StatusBadge status={t.state} />
                </div>
              ))
            )}
          </div>
        )}

        {subTab === "maint" && (
          <div className="space-y-2">
            {vMaint.length === 0 ? (
              <p className="text-xs py-4 text-center" style={{ color: "var(--text-muted)" }}>No service history recorded.</p>
            ) : (
              vMaint.map((m) => (
                <div key={m.id} className="p-3 rounded-lg" style={{ border: "1px solid var(--border-subtle)" }}>
                  <div className="flex justify-between items-start gap-2">
                    <div className="text-xs font-bold">{m.maintenanceType}</div>
                    <StatusBadge status={m.status} />
                  </div>
                  <div className="flex justify-between text-[11px] mt-1.5 font-mono" style={{ color: "var(--text-muted)" }}>
                    <span>{new Date(m.date).toLocaleDateString()}</span>
                    <span className="font-bold" style={{ color: "var(--text-primary)" }}>{formatCurrency(m.cost)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {subTab === "costs" && isFinancialRole && (
          <div className="space-y-2">
            {vFuel.map((f) => (
              <div key={`f-${f.id}`} className="p-2.5 rounded-lg flex justify-between text-xs" style={{ border: "1px solid var(--border-subtle)" }}>
                <div>
                  <span className="font-semibold">Fuel Refill</span> · <span className="font-mono">{f.liters} L</span>
                  <div className="font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>{new Date(f.date).toLocaleDateString()}</div>
                </div>
                <span className="font-mono font-bold">{formatCurrency(f.cost)}</span>
              </div>
            ))}
            {vExp.map((e) => (
              <div key={`e-${e.id}`} className="p-2.5 rounded-lg flex justify-between text-xs" style={{ border: "1px solid var(--border-subtle)" }}>
                <div>
                  <span className="font-semibold capitalize">{e.expenseType}</span>
                  <div className="font-mono text-[10px]" style={{ color: "var(--text-muted)" }}>{new Date(e.date).toLocaleDateString()}</div>
                </div>
                <span className="font-mono font-bold">{formatCurrency(e.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </DrawerShell>
  );
}

/* ============================================================
   2. TRIP WAYBILL & LIFECYCLE DRAWER
   ============================================================ */
export function TripDrawer({
  trip,
  onClose,
  canOperate,
  onDispatch,
  onComplete,
  onCancel,
}: {
  trip: any | null;
  onClose: () => void;
  canOperate: boolean;
  onDispatch: (id: number) => void;
  onComplete: (trip: any) => void;
  onCancel: (id: number) => void;
}) {
  if (!trip) return null;

  const maxCap = trip.vehicle?.maxLoadCapacity || 0;
  const loadPct = maxCap > 0 ? Math.min(100, (trip.cargoWeight / maxCap) * 100) : 0;
  const efficiency =
    trip.state === "completed" && trip.actualDistance && trip.fuelConsumed
      ? (trip.actualDistance / trip.fuelConsumed).toFixed(2)
      : null;

  const steps = [
    { label: "Order Drafted", done: true, time: "Scheduled" },
    {
      label: "Dispatched onto Corridor",
      done: trip.state === "dispatched" || trip.state === "completed",
      time: trip.dispatchDate ? new Date(trip.dispatchDate).toLocaleString() : "Pending",
    },
    {
      label: trip.state === "cancelled" ? "Order Cancelled" : "Delivery Completed",
      done: trip.state === "completed" || trip.state === "cancelled",
      time: trip.completionDate
        ? new Date(trip.completionDate).toLocaleString()
        : trip.state === "cancelled"
        ? "Cancelled"
        : "In Progress",
    },
  ];

  return (
    <DrawerShell
      open={!!trip}
      onClose={onClose}
      title={`Waybill ${trip.name}`}
      subtitle={`${trip.source} → ${trip.destination}`}
    >
      <div className="flex items-center justify-between p-4 rounded-lg" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}>
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Dispatch State</div>
          <div className="mt-1"><StatusBadge status={trip.state} /></div>
        </div>
        {trip.vehicle?.registrationNumber && (
          <div className="text-right">
            <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Assigned Unit</div>
            <div className="mt-1"><span className="plate-chip">{trip.vehicle.registrationNumber}</span></div>
          </div>
        )}
      </div>

      {/* Lifecycle Stepper */}
      <div className="p-4 rounded-lg space-y-3" style={{ border: "1px solid var(--border-subtle)" }}>
        <div className="text-xs font-bold">Execution Timeline</div>
        <div className="space-y-3">
          {steps.map((st, idx) => (
            <div key={st.label} className="flex items-start gap-3">
              <div
                className="w-5 h-5 rounded-full flex items-center justify-center font-mono text-[10px] font-bold shrink-0 mt-0.5"
                style={{
                  background: st.done ? "var(--accent)" : "var(--bg-elevated)",
                  color: st.done ? "#ffffff" : "var(--text-muted)",
                  border: st.done ? "none" : "1px solid var(--border-default)",
                }}
              >
                {idx + 1}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold" style={{ color: st.done ? "var(--text-primary)" : "var(--text-muted)" }}>
                  {st.label}
                </div>
                <div className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                  {st.time}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Axle Payload Utilization */}
      <div className="p-4 rounded-lg space-y-2.5" style={{ border: "1px solid var(--border-subtle)" }}>
        <div className="flex justify-between text-xs">
          <span className="font-semibold">Cargo Payload Utilization</span>
          <span className="font-mono font-bold">
            {formatNumber(trip.cargoWeight)} / {formatNumber(maxCap)} kg ({loadPct.toFixed(0)}%)
          </span>
        </div>
        <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "var(--bg-elevated)" }}>
          <div
            className="h-full rounded-full"
            style={{
              width: `${loadPct}%`,
              background: loadPct > 90 ? "var(--status-warning)" : "var(--status-success)",
            }}
          />
        </div>
      </div>

      {/* Route & Crew Specs */}
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="p-3 rounded-lg" style={{ border: "1px solid var(--border-subtle)" }}>
          <div className="text-[10px] font-semibold uppercase" style={{ color: "var(--text-muted)" }}>Vehicle Model</div>
          <div className="font-bold mt-1">{trip.vehicle?.name || "—"}</div>
        </div>
        <div className="p-3 rounded-lg" style={{ border: "1px solid var(--border-subtle)" }}>
          <div className="text-[10px] font-semibold uppercase" style={{ color: "var(--text-muted)" }}>Assigned Driver</div>
          <div className="font-bold mt-1">{trip.driver?.name || "—"}</div>
        </div>
        <div className="p-3 rounded-lg" style={{ border: "1px solid var(--border-subtle)" }}>
          <div className="text-[10px] font-semibold uppercase" style={{ color: "var(--text-muted)" }}>Planned / Actual</div>
          <div className="font-mono font-bold mt-1">
            {trip.plannedDistance} km / {trip.actualDistance ? `${trip.actualDistance} km` : "—"}
          </div>
        </div>
        <div className="p-3 rounded-lg" style={{ border: "1px solid var(--border-subtle)" }}>
          <div className="text-[10px] font-semibold uppercase" style={{ color: "var(--text-muted)" }}>Fuel Efficiency</div>
          <div className="font-mono font-bold mt-1" style={{ color: efficiency ? "var(--status-success)" : "var(--text-muted)" }}>
            {efficiency ? `${efficiency} km/L (${trip.fuelConsumed} L)` : "Pending completion"}
          </div>
        </div>
      </div>

      {/* Workflow Actions */}
      {canOperate && (trip.state === "draft" || trip.state === "dispatched") && (
        <div className="flex flex-wrap gap-2 pt-3" style={{ borderTop: "1px solid var(--border-subtle)" }}>
          {trip.state === "draft" && (
            <button
              type="button"
              onClick={() => {
                onDispatch(trip.id);
                onClose();
              }}
              className="flex-1 py-2 px-4 rounded-lg text-xs font-semibold cursor-pointer"
              style={{ background: "var(--accent)", color: "#ffffff", border: "none" }}
            >
              Dispatch onto Route
            </button>
          )}
          {trip.state === "dispatched" && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onComplete(trip);
              }}
              className="flex-1 py-2 px-4 rounded-lg text-xs font-semibold cursor-pointer"
              style={{ background: "var(--status-success)", color: "#ffffff", border: "none" }}
            >
              Complete & Record Fuel
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onCancel(trip.id);
              onClose();
            }}
            className="py-2 px-4 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ background: "var(--bg-elevated)", color: "var(--text-secondary)", border: "1px solid var(--border-default)" }}
          >
            Cancel Order
          </button>
        </div>
      )}
    </DrawerShell>
  );
}

/* ============================================================
   3. DRIVER COMPLIANCE DRAWER
   ============================================================ */
export function DriverDrawer({
  driver,
  onClose,
  trips,
  canManage,
  onRenewLicense,
  onUpdateStatus,
}: {
  driver: any | null;
  onClose: () => void;
  trips: any[];
  canManage: boolean;
  onRenewLicense: (id: number) => void;
  onUpdateStatus: (id: number, status: string) => void;
}) {
  if (!driver) return null;

  const daysLeft = daysUntil(driver.licenseExpiryDate);
  const dTrips = trips.filter((t) => t.driverId === driver.id || t.driver?.id === driver.id);

  return (
    <DrawerShell
      open={!!driver}
      onClose={onClose}
      title={driver.name}
      subtitle={`${driver.licenseNumber} · ${driver.licenseCategory || "Commercial"}`}
    >
      <div className="flex items-center justify-between p-4 rounded-lg" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border-subtle)" }}>
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center font-mono text-sm font-bold"
            style={{ background: "var(--accent)", color: "#ffffff" }}
          >
            {getInitials(driver.name)}
          </div>
          <div>
            <div className="text-sm font-bold">{driver.name}</div>
            <div className="font-mono text-xs" style={{ color: "var(--text-muted)" }}>{driver.contactNumber || "No phone"}</div>
          </div>
        </div>
        <StatusBadge status={driver.status} />
      </div>

      {/* License Compliance Card */}
      <div className="p-4 rounded-lg space-y-3" style={{ border: "1px solid var(--border-subtle)" }}>
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
              Commercial License Validity
            </div>
            <div className="font-mono text-sm font-bold mt-1" style={{ color: daysLeft <= 15 ? "var(--status-danger)" : "var(--text-primary)" }}>
              Expires {new Date(driver.licenseExpiryDate).toLocaleDateString()} ({daysLeft < 0 ? "EXPIRED" : `${daysLeft} days left`})
            </div>
          </div>
          {canManage && daysLeft <= 30 && (
            <button
              type="button"
              onClick={() => onRenewLicense(driver.id)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
              style={{ background: "var(--accent)", color: "#ffffff", border: "none" }}
            >
              Renew (+2 Yrs)
            </button>
          )}
        </div>
        {driver.safetyScore !== null && driver.safetyScore !== undefined && (
          <div className="pt-3" style={{ borderTop: "1px solid var(--border-subtle)" }}>
            <div className="flex justify-between text-xs mb-1.5">
              <span style={{ color: "var(--text-secondary)" }}>Safety Compliance Index</span>
              <span className="font-mono font-bold">{driver.safetyScore}%</span>
            </div>
            <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "var(--bg-elevated)" }}>
              <div
                className="h-full rounded-full"
                style={{
                  width: `${driver.safetyScore}%`,
                  background: driver.safetyScore >= 85 ? "var(--status-success)" : driver.safetyScore >= 65 ? "var(--status-warning)" : "var(--status-danger)",
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Status Controls for Safety / Manager */}
      {canManage && driver.status !== "on_trip" && (
        <div className="p-4 rounded-lg space-y-2.5" style={{ border: "1px solid var(--border-subtle)" }}>
          <div className="text-xs font-bold">Duty Roster Control</div>
          <div className="flex gap-2">
            {(["available", "off_duty", "suspended"] as const).map((st) => (
              <button
                key={st}
                type="button"
                disabled={driver.status === st}
                onClick={() => onUpdateStatus(driver.id, st)}
                className="flex-1 py-1.5 px-2.5 rounded-md text-xs font-semibold capitalize cursor-pointer"
                style={{
                  background: driver.status === st ? "var(--bg-elevated)" : "transparent",
                  color: driver.status === st ? "var(--text-primary)" : "var(--text-muted)",
                  border: "1px solid var(--border-default)",
                }}
              >
                {st.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Driver Trip Log */}
      <div>
        <div className="text-xs font-bold mb-2.5">Assigned Trip History ({dTrips.length})</div>
        <div className="space-y-2">
          {dTrips.length === 0 ? (
            <p className="text-xs py-4 text-center" style={{ color: "var(--text-muted)" }}>No trips assigned yet.</p>
          ) : (
            dTrips.map((t) => (
              <div key={t.id} className="p-3 rounded-lg flex items-center justify-between gap-2" style={{ border: "1px solid var(--border-subtle)" }}>
                <div className="min-w-0">
                  <div className="font-mono text-xs font-bold">{t.name}</div>
                  <div className="text-xs truncate" style={{ color: "var(--text-secondary)" }}>{t.source} → {t.destination}</div>
                </div>
                <StatusBadge status={t.state} />
              </div>
            ))
          )}
        </div>
      </div>
    </DrawerShell>
  );
}
