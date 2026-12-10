"use client";

const STATUS_STYLES: Record<string, { color: string; bg: string; border: string; label: string }> = {
  available:  { color: "var(--status-success)", bg: "rgba(20, 184, 166, 0.10)", border: "rgba(20, 184, 166, 0.28)", label: "Available" },
  on_trip:    { color: "var(--status-info)",    bg: "rgba(59, 130, 246, 0.10)", border: "rgba(59, 130, 246, 0.28)", label: "On Route" },
  in_shop:    { color: "var(--status-warning)", bg: "rgba(245, 158, 11, 0.11)", border: "rgba(245, 158, 11, 0.30)", label: "In Shop" },
  retired:    { color: "var(--status-danger)",  bg: "rgba(244, 63, 94, 0.10)",  border: "rgba(244, 63, 94, 0.26)",  label: "Retired" },
  off_duty:   { color: "var(--text-muted)",     bg: "var(--bg-elevated)",       border: "var(--border-default)",    label: "Off Duty" },
  suspended:  { color: "var(--status-danger)",  bg: "rgba(244, 63, 94, 0.10)",  border: "rgba(244, 63, 94, 0.28)",  label: "Suspended" },
  draft:      { color: "var(--text-secondary)", bg: "var(--bg-elevated)",       border: "var(--border-default)",    label: "Draft" },
  dispatched: { color: "var(--accent)",         bg: "var(--accent-soft)",       border: "var(--accent-border)",     label: "Dispatched" },
  completed:  { color: "var(--status-success)", bg: "rgba(20, 184, 166, 0.10)", border: "rgba(20, 184, 166, 0.28)", label: "Completed" },
  cancelled:  { color: "var(--text-muted)",     bg: "var(--bg-elevated)",       border: "var(--border-default)",    label: "Cancelled" },
  active:     { color: "var(--status-warning)", bg: "rgba(245, 158, 11, 0.11)", border: "rgba(245, 158, 11, 0.30)", label: "Open Order" },
  closed:     { color: "var(--status-success)", bg: "rgba(20, 184, 166, 0.10)", border: "rgba(20, 184, 166, 0.28)", label: "Closed" },
};

export function StatusBadge({ status }: { status: string }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES.draft;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "3px 9px",
        borderRadius: "6px",
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "0.01em",
        background: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
        whiteSpace: "nowrap",
      }}
    >
      <span
        style={{
          width: "6px",
          height: "6px",
          borderRadius: "50%",
          background: s.color,
          flexShrink: 0,
        }}
      />
      {s.label}
    </span>
  );
}
