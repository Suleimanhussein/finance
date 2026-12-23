import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Target,
  Trash2,
} from "lucide-react";
import ConfirmModal from "../components/ConfirmModal";
import StatCard from "../components/StatCard";
import { useToast } from "../context/ToastContext";
import { useDrawer } from "../contexts/DrawerContext";
import {
  budgetApi,
  categoryApi,
  extractErrorMessage,
} from "../services/api";
import { CategoryIcon } from "../utils/categoryIcons";
import { MONTH_NAMES, formatCurrency, formatDate } from "../utils/formatters";

export default function BudgetsPage() {
  const { showToast } = useToast();
  const { openDrawer } = useDrawer();

  const now = new Date();
  const [year, setYear] = useState(now.getUTCFullYear());
  const [month, setMonth] = useState(now.getUTCMonth() + 1);

  const [data, setData] = useState({ budgets: [], summary: {} });
  const [categoryMetaList, setCategoryMetaList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchBudgets = useCallback(async () => {
    setLoading(true);
    try {
      const [budgetRes, detailsRes] = await Promise.all([
        budgetApi.list(year, month),
        categoryApi
          .details()
          .catch(() => ({ defaultCategories: [], customCategories: [] })),
      ]);
      setData(budgetRes);
      setCategoryMetaList([
        ...(detailsRes.defaultCategories || []),
        ...(detailsRes.customCategories || []),
      ]);
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to load budgets"), "error");
    } finally {
      setLoading(false);
    }
  }, [year, month, showToast]);

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  useEffect(() => {
    const onChanged = () => fetchBudgets();
    window.addEventListener("finpulse:transactions-changed", onChanged);
    window.addEventListener("finpulse:budgets-changed", onChanged);
    window.addEventListener("finpulse:categories-changed", onChanged);
    return () => {
      window.removeEventListener("finpulse:transactions-changed", onChanged);
      window.removeEventListener("finpulse:budgets-changed", onChanged);
      window.removeEventListener("finpulse:categories-changed", onChanged);
    };
  }, [fetchBudgets]);

  const categoryMetaMap = useMemo(() => {
    const map = new Map();
    categoryMetaList.forEach((cat) => {
      map.set(cat.name, cat);
    });
    return map;
  }, [categoryMetaList]);

  const shiftMonth = (delta) => {
    const d = new Date(Date.UTC(year, month - 1 + delta, 1));
    setYear(d.getUTCFullYear());
    setMonth(d.getUTCMonth() + 1);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await budgetApi.remove(deleteTarget._id);
      showToast("Budget removed");
      setDeleteTarget(null);
      window.dispatchEvent(new Event("finpulse:budgets-changed"));
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to delete budget"), "error");
    } finally {
      setDeleting(false);
    }
  };

  const { summary = {}, budgets = [] } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-oliveink">
            Monthly Budgets
          </h2>
          <p className="mt-1 text-sm text-oliveink/65">
            Set category spending limits and monitor progress in real time
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-xl border border-oliveborder bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="rounded-lg p-2 text-oliveink/70 hover:bg-limeglow hover:text-oliveink"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[130px] text-center text-sm font-semibold text-oliveink">
              {MONTH_NAMES[month - 1]} {year}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="rounded-lg p-2 text-oliveink/70 hover:bg-limeglow hover:text-oliveink"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => openDrawer("budget", { year, month })}
            className="inline-flex items-center gap-2 rounded-xl bg-oliveink px-4 py-2.5 text-sm font-semibold text-limeglow shadow-sm hover:bg-oliveink/90"
          >
            <Plus className="h-4 w-4" />
            Create Budget
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Budgeted"
          value={formatCurrency(summary.totalBudgeted || 0)}
          subtitle={`Across ${budgets.length} category ${budgets.length === 1 ? "budget" : "budgets"}`}
          icon={Target}
          accent="lime"
        />
        <StatCard
          title="Spent in Budgeted Categories"
          value={formatCurrency(summary.totalBudgetSpent || 0)}
          subtitle={`All expenses this month: ${formatCurrency(summary.totalMonthExpenses || 0)}`}
          icon={AlertTriangle}
          accent="amber"
        />
        <StatCard
          title="Remaining Allowance"
          value={formatCurrency(summary.remainingBudget || 0)}
          subtitle={
            (summary.remainingBudget || 0) < 0
              ? "Budget exceeded"
              : "Available within limits"
          }
          icon={CheckCircle2}
          accent={(summary.remainingBudget || 0) < 0 ? "rose" : "lime"}
        />
      </div>

      {/* Budget Cards */}
      {loading ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-oliveborder bg-white">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-oliveink border-t-limeglow" />
        </div>
      ) : budgets.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-oliveborder bg-white p-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-limeglow text-oliveink">
            <Target className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-oliveink">
            No budgets for {MONTH_NAMES[month - 1]} {year}
          </h3>
          <p className="mt-1 max-w-sm text-sm text-oliveink/60">
            Create spending caps per category to stay on top of your monthly financial goals.
          </p>
          <button
            type="button"
            onClick={() => openDrawer("budget", { year, month })}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-oliveink px-4 py-2 text-sm font-semibold text-limeglow hover:bg-oliveink/90"
          >
            <Plus className="h-4 w-4" />
            Create Budget
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {budgets.map((b) => {
            const catMeta = categoryMetaMap.get(b.category);
            const catColor = catMeta?.color || "#283113";
            const catIcon = catMeta?.icon || "Tag";

            const statusStyles = {
              ok: {
                badge: "border border-oliveink/15 bg-limeglow text-oliveink",
                label: "On Track",
                bar: "bg-oliveink",
              },
              warning: {
                badge: "bg-amber-100 text-amber-800",
                label: "Near Limit",
                bar: "bg-amber-500",
              },
              exceeded: {
                badge: "bg-rose-50 text-rose-700",
                label: "Exceeded",
                bar: "bg-rose-500",
              },
            }[b.status];

            return (
              <div
                key={b._id}
                className="rounded-2xl border border-oliveborder bg-white p-5 shadow-sm transition hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                      style={{ backgroundColor: catColor }}
                    >
                      <CategoryIcon name={catIcon} className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-oliveink">
                        {b.name || b.category}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="inline-block rounded-full border border-oliveborder bg-ivorybg px-2 py-0.5 text-[11px] font-medium text-oliveink">
                          {b.category}
                        </span>
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyles.badge}`}
                        >
                          {statusStyles.label} • {b.percentUsed}%
                        </span>
                      </div>
                      {b.startDate && b.endDate && (
                        <p className="mt-1 text-[11px] text-oliveink/55">
                          {formatDate(b.startDate)} – {formatDate(b.endDate)}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        openDrawer("budget", { editData: b, year, month })
                      }
                      className="rounded-lg p-1.5 text-oliveink/45 hover:bg-limeglow hover:text-oliveink"
                      aria-label={`Edit ${b.category} budget`}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(b)}
                      className="rounded-lg p-1.5 text-oliveink/45 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Delete ${b.category} budget`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="font-bold text-oliveink">
                      {formatCurrency(b.spent)}
                    </span>
                    <span className="text-xs text-oliveink/60">
                      of {formatCurrency(b.limit)}
                    </span>
                  </div>
                  <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-ivorybg">
                    <div
                      className={`h-full rounded-full transition-all ${statusStyles.bar}`}
                      style={{ width: `${Math.min(100, b.percentUsed)}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs font-medium text-oliveink/65">
                    {b.remaining >= 0
                      ? `${formatCurrency(b.remaining)} remaining`
                      : `${formatCurrency(Math.abs(b.remaining))} over budget`}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Budget"
        message={`Remove the ${deleteTarget?.name || deleteTarget?.category} budget?`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
