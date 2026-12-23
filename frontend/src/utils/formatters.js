export const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  (typeof window !== "undefined" && window.location.port === "5173"
    ? ""
    : "http://localhost:5000");

export const DEFAULT_CATEGORY_COLORS = {
  Food: "#f97316",
  Transport: "#3b82f6",
  Shopping: "#ec4899",
  Education: "#8b5cf6",
  Health: "#ef4444",
  Entertainment: "#eab308",
  Bills: "#64748b",
  Salary: "#10b981",
  Business: "#14b8a6",
  Other: "#6366f1",
};

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function formatCurrency(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatDate(dateInput) {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function toInputDate(dateInput) {
  if (!dateInput) return new Date().toISOString().split("T")[0];
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return new Date().toISOString().split("T")[0];
  return d.toISOString().split("T")[0];
}

export function resolveAssetUrl(url) {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  const base =
    import.meta.env.VITE_API_URL ||
    (window.location.port === "5173" ? "" : "http://localhost:5000");
  return `${base}${url.startsWith("/") ? url : `/${url}`}`;
}

export function getCategoryColor(category, customCategories = []) {
  if (DEFAULT_CATEGORY_COLORS[category]) {
    return DEFAULT_CATEGORY_COLORS[category];
  }
  const custom = customCategories.find((c) => c.name === category);
  if (custom?.color) return custom.color;
  const palette = ["#0ea5e9", "#10b981", "#f59e0b", "#6366f1", "#ec4899", "#14b8a6"];
  let hash = 0;
  for (let i = 0; i < String(category).length; i += 1) {
    hash = String(category).charCodeAt(i) + ((hash << 5) - hash);
  }
  return palette[Math.abs(hash) % palette.length];
}
