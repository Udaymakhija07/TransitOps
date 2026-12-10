export function getApiBaseUrl(): string {
  if (typeof window !== "undefined") {
    const h = window.location.hostname;
    if (h === "localhost" || h === "127.0.0.1") {
      return "http://localhost:5005/api";
    }
  }
  return "https://transitops-backend-5f1v.onrender.com/api";
}

export function getAuthBaseUrl(): string {
  if (typeof window !== "undefined") {
    const h = window.location.hostname;
    if (h === "localhost" || h === "127.0.0.1") {
      return "http://localhost:5005/api/auth";
    }
  }
  return "https://transitops-backend-5f1v.onrender.com/api/auth";
}

export function formatCurrency(val: number | undefined | null): string {
  const num = Number(val || 0);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatNumber(val: number | undefined | null): string {
  return new Intl.NumberFormat("en-US").format(Number(val || 0));
}

export function daysUntil(dateStr: string | Date): number {
  const target = new Date(dateStr).getTime();
  const now = Date.now();
  return Math.ceil((target - now) / (1000 * 60 * 60 * 24));
}

export function getInitials(name: string | undefined): string {
  if (!name) return "TO";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
