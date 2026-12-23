import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Percent,
  Target,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import StatCard from "../components/StatCard";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useDrawer } from "../contexts/DrawerContext";
import {
  budgetApi,
  categoryApi,
  extractErrorMessage,
  transactionApi,
} from "../services/api";
import {
  MONTH_NAMES,
  formatCurrency,
  formatDate,
  getCategoryColor,
} from "../utils/formatters";

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { openDrawer } = useDrawer();

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getUTCFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getUTCMonth() + 1);

  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [budgetsData, setBudgetsData] = useState(null);
  const [customCategories, setCustomCategories] = useState([]);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [sumRes, analyticsRes, budgetRes, catRes] = await Promise.all([
        transactionApi.monthlySummary(selectedYear, selectedMonth),
        transactionApi.analytics({ months: 6, year: selectedYear, month: selectedMonth }),
        budgetApi.list(selectedYear, selectedMonth),
        categoryApi.details().catch(() => ({ customCategories: [] })),
      ]);
      setSummary(sumRes);
      setAnalytics(analyticsRes);
      setBudgetsData(budgetRes);
      setCustomCategories(catRes.customCategories || []);
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to load dashboard"), "error");
    } finally {
      setLoading(false);
    }
  }, [selectedYear, selectedMonth, showToast]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    const onChanged = () => fetchDashboard();
    window.addEventListener("finpulse:transactions-changed", onChanged);
    window.addEventListener("finpulse:budgets-changed", onChanged);
    window.addEventListener("finpulse:categories-changed", onChanged);
    return () => {
      window.removeEventListener("finpulse:transactions-changed", onChanged);
      window.removeEventListener("finpulse:budgets-changed", onChanged);
      window.removeEventListener("finpulse:categories-changed", onChanged);
    };
  }, [fetchDashboard]);

  const shiftMonth = (delta) => {
    const d = new Date(Date.UTC(selectedYear, selectedMonth - 1 + delta, 1));
    setSelectedYear(d.getUTCFullYear());
    setSelectedMonth(d.getUTCMonth() + 1);
  };

  const expenseCategories = useMemo(() => {
    if (!summary?.categories) return [];
    return Object.entries(summary.categories)
      .filter(([, vals]) => vals.expenses > 0)
      .map(([name, vals]) => ({
        name,
        value: vals.expenses,
        color: getCategoryColor(name, customCategories),
      }))
      .sort((a, b) => b.value - a.value);
  }, [summary, customCategories]);

  const monthlyIncome = summary?.totalIncome || 0;
  const monthlyExpenses = summary?.totalExpenses || 0;
  const monthlyBalance = summary?.balance || 0;
  const savingsRate =
    monthlyIncome > 0
      ? Math.round(((monthlyIncome - monthlyExpenses) / monthlyIncome) * 1000) / 10
      : 0;

  const overallBudgetTarget = user?.monthlyBudget || 0;
  const overallBudgetPct =
    overallBudgetTarget > 0
      ? Math.min(100, Math.round((monthlyExpenses / overallBudgetTarget) * 100))
      : 0;

  const tooltipStyle = {
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    border: "1px solid #e2e7d5",
    color: "#283113",
    boxShadow: "0 10px 15px -3px rgb(40 49 19 / 0.08)",
  };

  return (
    <div className="space-y-6">
      {/* Header & Month Selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-oliveink">
            Financial Overview
          </h2>
          <p className="mt-1 text-sm text-oliveink/65">
            Monthly breakdown and cashflow performance
          </p>
        </div>

        <div className="inline-flex items-center gap-2 self-start rounded-xl border border-oliveborder bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="rounded-lg p-2 text-oliveink/70 hover:bg-limeglow hover:text-oliveink"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[140px] text-center text-sm font-semibold text-oliveink">
            {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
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
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="All-Time Net Balance"
          value={loading ? "—" : formatCurrency(analytics?.allTime?.balance || 0)}
          subtitle={`${analytics?.allTime?.transactionCount || 0} total transactions`}
          icon={Wallet}
          accent="lime"
        />
        <StatCard
          title="Monthly Income"
          value={loading ? "—" : formatCurrency(monthlyIncome)}
          subtitle={`${MONTH_NAMES[selectedMonth - 1]} inflow`}
          icon={ArrowUpRight}
          accent="lime"
        />
        <StatCard
          title="Monthly Expenses"
          value={loading ? "—" : formatCurrency(monthlyExpenses)}
          subtitle={`${summary?.transactionCount || 0} transactions this month`}
          icon={ArrowDownRight}
          accent="rose"
        />
        <StatCard
          title="Monthly Savings Rate"
          value={loading ? "—" : `${savingsRate}%`}
          subtitle={`Net: ${formatCurrency(monthlyBalance)}`}
          icon={Percent}
          accent="lime"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* 6-Month Cashflow */}
        <div className="rounded-2xl border border-oliveborder bg-white p-6 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-oliveink">6-Month Cashflow</h3>
              <p className="text-xs text-oliveink/60">
                Income vs. expenses leading up to {MONTH_NAMES[selectedMonth - 1]}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-oliveink/80">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-oliveink" /> Income
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> Expenses
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            {analytics?.monthlyTrend?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.monthlyTrend}
                  margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e7d5" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "#5a6342", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#5a6342", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={64}
                    tickFormatter={(v) =>
                      v >= 1000 ? `$${(v / 1000).toFixed(1)}k` : `$${v}`
                    }
                  />
                  <Tooltip
                    formatter={(val) => formatCurrency(val)}
                    contentStyle={tooltipStyle}
                  />
                  <Bar dataKey="income" name="Income" fill="#283113" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#e11d48" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-oliveink/50">
                No trend data available yet
              </div>
            )}
          </div>
        </div>

        {/* Expense Breakdown */}
        <div className="rounded-2xl border border-oliveborder bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-oliveink">Expense Breakdown</h3>
          <p className="text-xs text-oliveink/60">
            {MONTH_NAMES[selectedMonth - 1]} {selectedYear} spending by category
          </p>

          {expenseCategories.length > 0 ? (
            <>
              <div className="mt-3 h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={expenseCategories}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={3}
                    >
                      {expenseCategories.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val) => formatCurrency(val)}
                      contentStyle={tooltipStyle}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-3 max-h-36 space-y-2 overflow-y-auto pr-1">
                {expenseCategories.map((cat) => {
                  const pct =
                    monthlyExpenses > 0
                      ? Math.round((cat.value / monthlyExpenses) * 100)
                      : 0;
                  return (
                    <div
                      key={cat.name}
                      className="flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="font-medium text-oliveink/85">{cat.name}</span>
                      </div>
                      <span className="font-semibold text-oliveink">
                        {formatCurrency(cat.value)}{" "}
                        <span className="font-normal text-oliveink/50">({pct}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex h-64 items-center justify-center text-center text-sm text-oliveink/50">
              No expenses recorded for {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Budgets + Recent Transactions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Budgets Widget */}
        <div className="rounded-2xl border border-oliveborder bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-limeglow text-oliveink">
                <Target className="h-4 w-4" />
              </div>
              <h3 className="text-base font-bold text-oliveink">Monthly Budgets</h3>
            </div>
            <Link
              to="/budgets"
              className="text-xs font-semibold text-oliveink underline decoration-limeglow decoration-2 underline-offset-4 hover:opacity-75"
            >
              Manage budgets →
            </Link>
          </div>

          {overallBudgetTarget > 0 && (
            <div className="mb-4 rounded-xl border border-oliveborder bg-ivorybg p-3.5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-oliveink/80">Overall Monthly Target</span>
                <span className="text-oliveink">
                  {formatCurrency(monthlyExpenses)} /{" "}
                  {formatCurrency(overallBudgetTarget)}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-oliveborder">
                <div
                  className={`h-full rounded-full transition-all ${
                    monthlyExpenses >= overallBudgetTarget
                      ? "bg-rose-500"
                      : overallBudgetPct >= 80
                        ? "bg-amber-500"
                        : "bg-oliveink"
                  }`}
                  style={{ width: `${overallBudgetPct}%` }}
                />
              </div>
            </div>
          )}

          {budgetsData?.budgets?.length ? (
            <div className="space-y-3.5">
              {budgetsData.budgets.slice(0, 4).map((b) => {
                const barColor =
                  b.status === "exceeded"
                    ? "bg-rose-500"
                    : b.status === "warning"
                      ? "bg-amber-500"
                      : "bg-oliveink";
                return (
                  <div key={b._id}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-oliveink">{b.category}</span>
                      <span className="text-xs text-oliveink/65">
                        <strong className="text-oliveink">
                          {formatCurrency(b.spent)}
                        </strong>{" "}
                        / {formatCurrency(b.limit)} ({b.percentUsed}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-ivorybg">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${Math.min(100, b.percentUsed)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex h-40 flex-col items-center justify-center rounded-xl border border-dashed border-oliveborder p-4 text-center">
              <p className="text-sm font-medium text-oliveink/70">
                No category budgets set for {MONTH_NAMES[selectedMonth - 1]}
              </p>
              <button
                type="button"
                onClick={() =>
                  openDrawer("budget", { year: selectedYear, month: selectedMonth })
                }
                className="mt-2 rounded-lg bg-limeglow px-3 py-1 text-xs font-semibold text-oliveink hover:opacity-90"
              >
                Create your first budget
              </button>
            </div>
          )}
        </div>

        {/* Recent Transactions */}
        <div className="rounded-2xl border border-oliveborder bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-bold text-oliveink">Recent Transactions</h3>
            <Link
              to="/transactions"
              className="text-xs font-semibold text-oliveink underline decoration-limeglow decoration-2 underline-offset-4 hover:opacity-75"
            >
              View all →
            </Link>
          </div>

          {analytics?.recentTransactions?.length ? (
            <div className="divide-y divide-oliveborder">
              {analytics.recentTransactions.map((tx) => {
                const color = getCategoryColor(tx.category, customCategories);
                return (
                  <div
                    key={tx._id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="h-3 w-3 shrink-0 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-oliveink">
                          {tx.title}
                        </p>
                        <p className="text-xs text-oliveink/60">
                          {tx.category} • {formatDate(tx.date)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`text-sm font-bold ${
                          tx.type === "income"
                            ? "rounded-md bg-limeglow px-2 py-0.5 text-oliveink"
                            : "text-rose-600"
                        }`}
                      >
                        {tx.type === "income" ? "+" : "-"}
                        {formatCurrency(tx.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openDrawer("transaction", { editData: tx })}
                        className="rounded-lg p-1.5 text-oliveink/45 hover:bg-ivorybg hover:text-oliveink"
                        aria-label={`Edit ${tx.title}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-oliveborder text-sm text-oliveink/60">
              No transactions yet. Click &quot;Add Transaction&quot; above to begin.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
