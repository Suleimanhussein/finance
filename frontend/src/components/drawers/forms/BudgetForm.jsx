import { useCallback, useEffect, useState } from "react";
import { useToast } from "../../../context/ToastContext";
import {
  budgetApi,
  categoryApi,
  extractErrorMessage,
} from "../../../services/api";
import { toInputDate } from "../../../utils/formatters";

function getMonthRangeStrings(yearInput, monthInput) {
  const now = new Date();
  const y = Number(yearInput) || now.getUTCFullYear();
  const m = Number(monthInput) || now.getUTCMonth() + 1;
  const start = new Date(Date.UTC(y, m - 1, 1)).toISOString().split("T")[0];
  const end = new Date(Date.UTC(y, m, 0)).toISOString().split("T")[0];
  return { start, end };
}

export default function BudgetForm({
  formId,
  initialProps = {},
  submittingRef,
  onSubmittingChange,
  onSuccess,
}) {
  const { showToast } = useToast();
  const editData = initialProps.editData || null;
  const defaults = getMonthRangeStrings(initialProps.year, initialProps.month);

  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: editData?.name || initialProps.name || "",
    category: editData?.category || initialProps.category || "",
    limit:
      editData?.limit !== undefined
        ? String(editData.limit)
        : initialProps.limit
          ? String(initialProps.limit)
          : "",
    startDate: editData?.startDate ? toInputDate(editData.startDate) : defaults.start,
    endDate: editData?.endDate ? toInputDate(editData.endDate) : defaults.end,
  });

  const loadCategories = useCallback(async () => {
    setLoadingCategories(true);
    try {
      const list = await categoryApi.list();
      const safeList = Array.isArray(list) ? list : [];
      setCategories(safeList);
      setForm((prev) => {
        if (prev.category && safeList.includes(prev.category)) return prev;
        if (prev.category && editData?.category === prev.category) return prev;
        const preferred = safeList.includes("Food") ? "Food" : safeList[0];
        return { ...prev, category: preferred || "" };
      });
    } catch {
      setError("Failed to load categories from database");
    } finally {
      setLoadingCategories(false);
    }
  }, [editData]);

  useEffect(() => {
    loadCategories();
    const onCatChanged = () => loadCategories();
    window.addEventListener("finpulse:categories-changed", onCatChanged);
    return () =>
      window.removeEventListener("finpulse:categories-changed", onCatChanged);
  }, [loadCategories]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setError("");

    if (!form.name.trim()) {
      setError("Please enter a budget name");
      return;
    }
    if (!form.category) {
      setError("Please select a category");
      return;
    }

    const limitNum = Number(form.limit);
    if (!Number.isFinite(limitNum) || limitNum < 1) {
      setError("Monthly budget limit must be at least $1");
      return;
    }
    if (!form.startDate || !form.endDate) {
      setError("Please select both start and end dates");
      return;
    }

    const start = new Date(`${form.startDate}T00:00:00.000Z`);
    const end = new Date(`${form.endDate}T23:59:59.999Z`);
    if (end < start) {
      setError("End date must be on or after start date");
      return;
    }

    onSubmittingChange(true);
    try {
      await budgetApi.upsert({
        name: form.name.trim(),
        category: form.category,
        limit: limitNum,
        month: start.getUTCMonth() + 1,
        year: start.getUTCFullYear(),
        startDate: start.toISOString(),
        endDate: end.toISOString(),
      });

      showToast(
        editData
          ? `Budget "${form.name.trim()}" updated`
          : `Budget "${form.name.trim()}" saved`,
      );
      window.dispatchEvent(new Event("finpulse:budgets-changed"));
      onSuccess();
    } catch (err) {
      const msg = extractErrorMessage(err, "Failed to save budget");
      setError(msg);
      showToast(msg, "error");
    } finally {
      onSubmittingChange(false);
    }
  };

  const allCategoryOptions =
    form.category && !categories.includes(form.category)
      ? [form.category, ...categories]
      : categories;

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Budget Name */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-oliveink">
          Budget Name
        </label>
        <input
          type="text"
          required
          maxLength={80}
          placeholder="e.g. Monthly Groceries Cap"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2.5 text-sm text-oliveink outline-none transition focus:border-oliveink focus:ring-2 focus:ring-limeglow"
        />
      </div>

      {/* Category */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-oliveink">
          Category
        </label>
        <select
          required
          disabled={loadingCategories}
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2.5 text-sm text-oliveink outline-none transition focus:border-oliveink focus:ring-2 focus:ring-limeglow disabled:opacity-60"
        >
          {loadingCategories ? (
            <option value="">Loading categories...</option>
          ) : allCategoryOptions.length === 0 ? (
            <option value="">No categories available</option>
          ) : (
            allCategoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))
          )}
        </select>
      </div>

      {/* Monthly Budget Limit */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-oliveink">
          Monthly Budget Limit ($)
        </label>
        <input
          type="number"
          min="1"
          step="0.01"
          required
          placeholder="e.g. 500.00"
          value={form.limit}
          onChange={(e) => setForm({ ...form, limit: e.target.value })}
          className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2.5 text-sm text-oliveink outline-none transition focus:border-oliveink focus:ring-2 focus:ring-limeglow"
        />
      </div>

      {/* Start Date & End Date */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-oliveink">
            Start Date
          </label>
          <input
            type="date"
            required
            value={form.startDate}
            onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2.5 text-sm text-oliveink outline-none transition focus:border-oliveink focus:ring-2 focus:ring-limeglow"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-oliveink">
            End Date
          </label>
          <input
            type="date"
            required
            min={form.startDate}
            value={form.endDate}
            onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2.5 text-sm text-oliveink outline-none transition focus:border-oliveink focus:ring-2 focus:ring-limeglow"
          />
        </div>
      </div>
    </form>
  );
}
