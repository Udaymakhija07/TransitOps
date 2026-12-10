"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ThemeToggle } from "../components/ThemeToggle";
import { BrandMark } from "../components/BrandMark";
import { getAuthBaseUrl } from "../lib/api";

const DEMO_ROLES = [
  {
    label: "Fleet Manager",
    email: "manager@transitops.com",
    scope: "Full operations, fleet & ROI",
    badge: "ADMIN",
  },
  {
    label: "Dispatcher",
    email: "dispatcher@transitops.com",
    scope: "Route planning & live dispatch",
    badge: "OPS",
  },
  {
    label: "Safety Officer",
    email: "safety@transitops.com",
    scope: "Driver audits & expiry alerts",
    badge: "SAFETY",
  },
  {
    label: "Financial Analyst",
    email: "analyst@transitops.com",
    scope: "Fuel ledger, tolls & expenses",
    badge: "FINANCE",
  },
];

const CORRIDOR_PREVIEW = [
  { id: "TRIP-00109", route: "Mumbai JNPT → Nashik MIDC", unit: "MH-46-BT-4821", load: "23.4t", status: "En Route", dot: "#14b8a6" },
  { id: "TRIP-00110", route: "Okhla ICD → Kanpur Depot", unit: "DL-01-GC-7742", load: "19.2t", status: "En Route", dot: "#14b8a6" },
  { id: "TRIP-00113", route: "Chakan MIDC → Waluj Hub", unit: "MH-12-TR-9991", load: "24.5t", status: "Scheduled", dot: "#ea580c" },
];

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [slowWakeMsg, setSlowWakeMsg] = useState(false);
  const [activeRole, setActiveRole] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const handleLogin = async (e: React.FormEvent | null, customEmail?: string, customPassword?: string) => {
    if (e) e.preventDefault();
    setLoading(true);
    setSlowWakeMsg(false);
    setErrorMsg("");

    const loginEmail = (customEmail || email).trim();
    const loginPassword = customPassword || password;

    const wakeTimer = setTimeout(() => {
      setSlowWakeMsg(true);
    }, 3000);

    try {
      const res = await fetch(`${getAuthBaseUrl()}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Authentication failed. Please check credentials.");
      }

      localStorage.setItem("transitops_token", data.token);
      localStorage.setItem("transitops_user", JSON.stringify(data.user));
      router.push("/");
    } catch (err: any) {
      setErrorMsg(err.message || "Unable to reach authentication server.");
    } finally {
      clearTimeout(wakeTimer);
      setLoading(false);
      setSlowWakeMsg(false);
      setActiveRole(null);
    }
  };

  const handleDemoLogin = (roleEmail: string) => {
    setActiveRole(roleEmail);
    setEmail(roleEmail);
    setPassword("password123");
    handleLogin(null, roleEmail, "password123");
  };

  return (
    <div
      className="min-h-screen grid grid-cols-1 lg:grid-cols-12"
      style={{ background: "var(--bg-base)", color: "var(--text-primary)" }}
    >
      {/* Left Operations Showcase Panel */}
      <div
        className="hidden lg:flex lg:col-span-6 xl:col-span-5 flex-col justify-between p-10 xl:p-12 relative overflow-hidden"
        style={{
          background: "#121417",
          color: "#f4f4f2",
          borderRight: "1px solid #23262d",
        }}
      >
        {/* Subtle architectural grid lines */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none opacity-[0.06]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="ops-grid" width="48" height="48" patternUnits="userSpaceOnUse">
              <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#ffffff" strokeWidth="0.75" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#ops-grid)" />
        </svg>

        {/* Top Wordmark */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandMark size={32} />
            <div>
              <div className="text-base font-bold tracking-tight text-white leading-none">
                TransitOps
              </div>
              <div className="text-[11px] font-mono text-zinc-400 mt-1">
                FREIGHT & FLEET CONTROL
              </div>
            </div>
          </div>
          <span className="font-mono text-[11px] px-2.5 py-1 rounded border border-zinc-700/80 text-zinc-300 bg-zinc-900/70">
            IN-CORRIDOR OPS
          </span>
        </div>

        {/* Center Editorial Copy + Live Corridor Board */}
        <div className="relative z-10 my-auto py-8 space-y-7">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-[#ea580c] font-semibold mb-3">
              Unified Dispatch & Cost Ledger
            </p>
            <h1 className="text-3xl xl:text-[34px] font-bold tracking-tight text-white leading-[1.18]">
              Every truck, trip permit, and fuel receipt in one operational console.
            </h1>
            <p className="mt-4 text-sm text-zinc-400 leading-relaxed max-w-md">
              Enforce axle payload limits before dispatch, catch expiring commercial driver licenses early, and track true asset ROI across corridors.
            </p>
          </div>

          {/* Crisp Telemetry Snapshot Card */}
          <div
            className="rounded-xl overflow-hidden"
            style={{
              background: "#181b20",
              border: "1px solid #272b33",
            }}
          >
            <div
              className="px-4 py-2.5 flex items-center justify-between text-[11px] font-mono"
              style={{ borderBottom: "1px solid #242830", color: "#9ca3af" }}
            >
              <span>ACTIVE CORRIDOR FEED</span>
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                LIVE SYNC
              </span>
            </div>
            <div className="divide-y divide-[#23272f]">
              {CORRIDOR_PREVIEW.map((item) => (
                <div key={item.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-white">
                        {item.id}
                      </span>
                      <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#22262e] text-zinc-300">
                        {item.unit}
                      </span>
                    </div>
                    <div className="text-xs text-zinc-400 mt-1 truncate">
                      {item.route}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-xs font-semibold text-zinc-200">
                      {item.load}
                    </div>
                    <div className="flex items-center justify-end gap-1.5 text-[11px] mt-1" style={{ color: item.dot }}>
                      <span className="w-1.5 h-1.5 rounded-full" style={{ background: item.dot }} />
                      {item.status}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Stats Strip */}
        <div
          className="relative z-10 grid grid-cols-3 gap-4 pt-6"
          style={{ borderTop: "1px solid #23262d" }}
        >
          <div>
            <div className="font-mono text-lg font-bold text-white">12 Units</div>
            <div className="text-xs text-zinc-400 mt-0.5">4 Regional Hubs</div>
          </div>
          <div>
            <div className="font-mono text-lg font-bold text-white">RBAC</div>
            <div className="text-xs text-zinc-400 mt-0.5">5 Role Scopes</div>
          </div>
          <div>
            <div className="font-mono text-lg font-bold text-white">15-Day</div>
            <div className="text-xs text-zinc-400 mt-0.5">License Watch</div>
          </div>
        </div>
      </div>

      {/* Right Authentication Workspace */}
      <div className="lg:col-span-6 xl:col-span-7 flex flex-col justify-between p-6 sm:p-10 relative">
        {/* Top bar (Mobile logo + Theme toggle) */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 lg:invisible">
            <BrandMark size={28} />
            <span className="font-bold text-sm tracking-tight">TransitOps</span>
          </div>
          <ThemeToggle />
        </div>

        {/* Center Sign-In Form */}
        <div className="w-full max-w-[420px] mx-auto my-8 animate-scale-up">
          <div className="mb-7">
            <h2 className="text-2xl font-bold tracking-tight" style={{ color: "var(--text-primary)" }}>
              Sign in to Console
            </h2>
            <p className="text-sm mt-1.5" style={{ color: "var(--text-muted)" }}>
              Enter your operator credentials or select a demo workspace role below.
            </p>
          </div>

          {errorMsg && (
            <div
              className="mb-5 px-4 py-3 rounded-lg flex items-start gap-2.5 text-xs font-medium"
              style={{
                background: "rgba(190, 18, 60, 0.08)",
                border: "1px solid rgba(190, 18, 60, 0.25)",
                color: "var(--status-danger)",
              }}
            >
              <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={(e) => handleLogin(e)} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold mb-1.5"
                style={{ color: "var(--text-secondary)" }}
              >
                Work Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="operator@transitops.com"
                style={{
                  width: "100%",
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border-default)",
                  borderRadius: "8px",
                  padding: "10px 14px",
                  color: "var(--text-primary)",
                  fontSize: "14px",
                  outline: "none",
                }}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-xs font-medium cursor-pointer"
                  style={{ color: "var(--text-muted)", background: "none", border: "none" }}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                style={{
                  width: "100%",
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border-default)",
                  borderRadius: "8px",
                  padding: "10px 14px",
                  color: "var(--text-primary)",
                  fontSize: "14px",
                  outline: "none",
                }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                padding: "11px 18px",
                borderRadius: "8px",
                background: "var(--accent)",
                color: "#ffffff",
                fontSize: "14px",
                fontWeight: 600,
                border: "none",
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.75 : 1,
                marginTop: "6px",
              }}
            >
              {loading ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  {slowWakeMsg ? "Waking dispatch server..." : "Signing in..."}
                </>
              ) : (
                "Sign In"
              )}
            </button>

            {slowWakeMsg && (
              <p className="text-[11px] text-center" style={{ color: "var(--text-muted)" }}>
                Free-tier API server is waking up from idle. This usually takes 10–20 seconds on the first request.
              </p>
            )}
          </form>

          {/* Clean Role Switcher */}
          <div className="mt-8 pt-6" style={{ borderTop: "1px solid var(--border-subtle)" }}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold" style={{ color: "var(--text-secondary)" }}>
                Instant Role Preview
              </span>
              <span className="font-mono text-[11px]" style={{ color: "var(--text-muted)" }}>
                pwd: password123
              </span>
            </div>

            <div
              className="rounded-xl overflow-hidden divide-y"
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--border-subtle)",
                borderColor: "var(--border-subtle)",
              }}
            >
              {DEMO_ROLES.map((r) => {
                const isThisLoading = loading && activeRole === r.email;
                return (
                  <button
                    key={r.email}
                    type="button"
                    disabled={loading}
                    onClick={() => handleDemoLogin(r.email)}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                    style={{
                      background: isThisLoading ? "var(--bg-elevated)" : "transparent",
                      borderBottomColor: "var(--border-subtle)",
                    }}
                    onMouseEnter={(e) => {
                      if (!loading) e.currentTarget.style.background = "var(--bg-elevated)";
                    }}
                    onMouseLeave={(e) => {
                      if (!isThisLoading) e.currentTarget.style.background = "transparent";
                    }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-semibold" style={{ color: "var(--text-primary)" }}>
                          {r.label}
                        </span>
                        <span
                          className="font-mono text-[10px] px-1.5 py-0.5 rounded font-semibold"
                          style={{
                            background: "var(--bg-elevated)",
                            color: "var(--text-muted)",
                            border: "1px solid var(--border-subtle)",
                          }}
                        >
                          {r.badge}
                        </span>
                      </div>
                      <div className="text-xs truncate mt-0.5" style={{ color: "var(--text-muted)" }}>
                        {r.scope}
                      </div>
                    </div>
                    <div className="shrink-0 flex items-center gap-1.5 text-xs font-medium" style={{ color: "var(--accent)" }}>
                      {isThisLoading ? "Opening..." : "Enter"}
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between text-xs" style={{ color: "var(--text-muted)" }}>
              <span>Testing driver mobile view?</span>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin("driver@transitops.com")}
                className="font-semibold underline underline-offset-2 cursor-pointer"
                style={{ color: "var(--text-secondary)", background: "none", border: "none" }}
              >
                Sign in as Driver (Amit Singh)
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="text-center text-xs" style={{ color: "var(--text-muted)" }}>
          TransitOps Fleet & Dispatch Management · Built with Next.js, Express & Prisma
        </div>
      </div>
    </div>
  );
}
