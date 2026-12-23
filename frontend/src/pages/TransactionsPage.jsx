import { useCallback, useEffect, useState } from "react";
import {
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import ConfirmModal from "../components/ConfirmModal";
import { useToast } from "../context/ToastContext";
import { useDrawer } from "../contexts/DrawerContext";
import {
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

const PAYMENT_LABELS = {
  card: "Card",
  bank_transfer: "Bank Transfer",
  cash: "Cash",
  other: "Other",
};

export default function TransactionsPage() {
  const { showToast } = useToast();
  const { openDrawer } = useDrawer();

  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 1,
  });
  const [categories, setCategories] = useState([]);
  const [customCategories, setCustomCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [category, setCategory] = useState("all");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState(String(new Date().getUTCFullYear()));
  const [sortBy, setSortBy] = useState("date");
  const [order, setOrder] = useState("desc");
  const [page, setPage] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadCategories = useCallback(() => {
    categoryApi.list().then(setCategories).catch(() => {});
    categoryApi
      .details()
      .then((res) => setCustomCategories(res.customCategories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadCategories();
    window.addEventListener("finpulse:categories-changed", loadCategories);
    return () =>
      window.removeEventListener("finpulse:categories-changed", loadCategories);
  }, [loadCategories]);

  const buildQueryParams = useCallback(
    (includePagination = true) => {
      const params = {
        sortBy,
        order,
      };
      if (search.trim()) params.search = search.trim();
      if (type !== "all") params.type = type;
      if (category !== "all") params.category = category;
      if (month && year) {
        params.month = month;
        params.year = year;
      }
      if (includePagination) {
        params.page = page;
        params.limit = 12;
      }
      return params;
    },
    [search, type, category, month, year, sortBy, order, page],
  );

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await transactionApi.list(buildQueryParams(true));
      if (Array.isArray(res)) {
        setTransactions(res);
      } else {
        setTransactions(res.transactions || []);
        setPagination(
          res.pagination || { total: 0, page: 1, limit: 12, totalPages: 1 },
        );
      }
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to load transactions"), "error");
    } finally {
      setLoading(false);
    }
  }, [buildQueryParams, showToast]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  useEffect(() => {
    const onChanged = () => fetchTransactions();
    window.addEventListener("finpulse:transactions-changed", onChanged);
    return () => window.removeEventListener("finpulse:transactions-changed", onChanged);
  }, [fetchTransactions]);

  const handleResetFilters = () => {
    setSearchInput("");
    setSearch("");
    setType("all");
    setCategory("all");
    setMonth("");
    setYear(String(new Date().getUTCFullYear()));
    setSortBy("date");
    setOrder("desc");
    setPage(1);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await transactionApi.remove(deleteTarget._id);
      showToast("Transaction deleted");
      setDeleteTarget(null);
      window.dispatchEvent(new Event("finpulse:transactions-changed"));
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to delete transaction"), "error");
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const blob = await transactionApi.exportCsv(buildQueryParams(false));
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "transactions.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("CSV exported");
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to export CSV"), "error");
    } finally {
      setExporting(false);
    }
  };

  const currentYear = new Date().getUTCFullYear();
  const years = Array.from({ length: 6 }, (_, i) => String(currentYear - i));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-oliveink">
            Transactions
          </h2>
          <p className="mt-1 text-sm text-oliveink/65">
            Search, filter, edit, and export your financial records
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-xl border border-oliveborder bg-white px-4 py-2 text-sm font-semibold text-oliveink shadow-sm transition hover:bg-ivorybg disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {exporting ? "Exporting..." : "Export CSV"}
          </button>
          <button
            type="button"
            onClick={() => openDrawer("transaction")}
            className="inline-flex items-center gap-2 rounded-xl bg-oliveink px-4 py-2 text-sm font-semibold text-limeglow shadow-sm transition hover:bg-oliveink/90"
          >
            <Plus className="h-4 w-4" />
            New Transaction
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-oliveborder bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-oliveink/45" />
            <input
              type="text"
              placeholder="Search title, category, or notes..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full rounded-xl border border-oliveborder bg-white py-2 pl-10 pr-3 text-sm text-oliveink outline-none transition focus:border-oliveink focus:ring-2 focus:ring-limeglow"
            />
          </div>

          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-oliveborder bg-white px-3 py-2 text-sm text-oliveink outline-none focus:border-oliveink"
          >
            <option value="all">All Types</option>
            <option value="income">Income Only</option>
            <option value="expense">Expense Only</option>
          </select>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-oliveborder bg-white px-3 py-2 text-sm text-oliveink outline-none focus:border-oliveink"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              value={month}
              onChange={(e) => {
                setMonth(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-oliveborder bg-white px-3 py-2 text-sm text-oliveink outline-none focus:border-oliveink"
            >
              <option value="">All Months</option>
              {MONTH_NAMES.map((mName, idx) => (
                <option key={mName} value={String(idx + 1)}>
                  {mName.slice(0, 3)}
                </option>
              ))}
            </select>

            {month && (
              <select
                value={year}
                onChange={(e) => {
                  setYear(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-oliveborder bg-white px-2.5 py-2 text-sm text-oliveink outline-none focus:border-oliveink"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex gap-2">
            <select
              value={`${sortBy}:${order}`}
              onChange={(e) => {
                const [s, o] = e.target.value.split(":");
                setSortBy(s);
                setOrder(o);
                setPage(1);
              }}
              className="w-full rounded-xl border border-oliveborder bg-white px-3 py-2 text-sm text-oliveink outline-none focus:border-oliveink"
            >
              <option value="date:desc">Newest First</option>
              <option value="date:asc">Oldest First</option>
              <option value="amount:desc">Highest Amount</option>
              <option value="amount:asc">Lowest Amount</option>
              <option value="title:asc">Title (A–Z)</option>
            </select>
            <button
              type="button"
              onClick={handleResetFilters}
              title="Reset filters"
              className="rounded-xl border border-oliveborder bg-white px-3 text-oliveink/60 hover:bg-limeglow hover:text-oliveink"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-oliveborder bg-white shadow-sm">
        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-oliveink border-t-limeglow" />
          </div>
        ) : transactions.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center p-6 text-center">
            <p className="text-base font-semibold text-oliveink">
              No matching transactions found
            </p>
            <p className="mt-1 text-sm text-oliveink/60">
              Try adjusting your filters or create a new transaction.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-oliveborder bg-ivorybg text-xs font-semibold uppercase tracking-wider text-oliveink/65">
                <tr>
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Title</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Method</th>
                  <th className="px-5 py-3.5 text-right">Amount</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-oliveborder">
                {transactions.map((tx) => {
                  const color = getCategoryColor(tx.category, customCategories);
                  return (
                    <tr key={tx._id} className="transition hover:bg-ivorybg/80">
                      <td className="whitespace-nowrap px-5 py-3.5 text-oliveink/75">
                        {formatDate(tx.date)}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-oliveink">{tx.title}</p>
                        {tx.notes && (
                          <p className="max-w-xs truncate text-xs text-oliveink/55">
                            {tx.notes}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-oliveborder bg-ivorybg px-2.5 py-1 text-xs font-medium text-oliveink">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: color }}
                          />
                          {tx.category}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs font-medium text-oliveink/65">
                        {PAYMENT_LABELS[tx.paymentMethod] || "Card"}
                      </td>
                      <td
                        className={`whitespace-nowrap px-5 py-3.5 text-right font-bold ${
                          tx.type === "income" ? "text-oliveink" : "text-rose-600"
                        }`}
                      >
                        <span
                          className={
                            tx.type === "income"
                              ? "rounded-md bg-limeglow px-2 py-0.5"
                              : ""
                          }
                        >
                          {tx.type === "income" ? "+" : "-"}
                          {formatCurrency(tx.amount)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openDrawer("transaction", { editData: tx })}
                            className="rounded-lg p-1.5 text-oliveink/45 hover:bg-limeglow hover:text-oliveink"
                            aria-label="Edit transaction"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(tx)}
                            className="rounded-lg p-1.5 text-oliveink/45 hover:bg-rose-50 hover:text-rose-600"
                            aria-label="Delete transaction"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.total > 0 && (
          <div className="flex flex-col items-center justify-between gap-3 border-t border-oliveborder px-5 py-3.5 text-xs text-oliveink/65 sm:flex-row">
            <span>
              Showing page <strong className="text-oliveink">{pagination.page}</strong> of{" "}
              <strong className="text-oliveink">{pagination.totalPages}</strong> (
              {pagination.total} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-oliveborder bg-white px-3 py-1.5 font-medium text-oliveink hover:bg-limeglow disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-oliveborder bg-white px-3 py-1.5 font-medium text-oliveink hover:bg-limeglow disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Transaction"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
