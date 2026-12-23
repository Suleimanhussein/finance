import { useCallback, useEffect, useState } from "react";
import { useToast } from "../../../context/ToastContext";
import {
  categoryApi,
  extractErrorMessage,
  transactionApi,
} from "../../../services/api";
import { toInputDate } from "../../../utils/formatters";

const PAYMENT_METHODS = [
  { value: "card", label: "Card" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "cash", label: "Cash" },
  { value: "other", label: "Other" },
];

export default function TransactionForm({
  formId,
  initialProps = {},
  submittingRef,
  onSubmittingChange,
  onSuccess,
}) {
  const { showToast } = useToast();
  const editData = initialProps.editData || null;

  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    type: editData?.type || initialProps.type || "expense",
    amount: editData?.amount !== undefined ? String(editData.amount) : "",
    category: editData?.category || initialProps.category || "",
    description: editData?.title || "",
    date: toInputDate(editData?.date || initialProps.date),
    paymentMethod: editData?.paymentMethod || "card",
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
        const preferred =
          prev.type === "income"
            ? safeList.includes("Salary")
              ? "Salary"
              : safeList[0]
            : safeList.includes("Food")
              ? "Food"
              : safeList[0];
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

  const handleTypeChange = (nextType) => {
    setForm((prev) => {
      let nextCategory = prev.category;
      if (nextType === "income" && prev.category === "Food" && categories.includes("Salary")) {
        nextCategory = "Salary";
      } else if (nextType === "expense" && prev.category === "Salary" && categories.includes("Food")) {
        nextCategory = "Food";
      }
      return { ...prev, type: nextType, category: nextCategory };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setError("");

    const numericAmount = Number(form.amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Amount must be greater than 0");
      return;
    }
    if (!form.category) {
      setError("Please select a category");
      return;
    }
    if (!form.description.trim()) {
      setError("Please enter a description");
      return;
    }
    if (!form.date) {
      setError("Please select a transaction date");
      return;
    }

    onSubmittingChange(true);
    try {
      const payload = {
        type: form.type,
        amount: numericAmount,
        category: form.category,
        title: form.description.trim(),
        notes: form.description.trim(),
        date: new Date(`${form.date}T12:00:00.000Z`).toISOString(),
        paymentMethod: form.paymentMethod,
      };

      if (editData?._id) {
        await transactionApi.update(editData._id, payload);
        showToast("Transaction updated");
      } else {
        await transactionApi.create(payload);
        showToast("Transaction added successfully");
      }

      window.dispatchEvent(new Event("finpulse:transactions-changed"));
      onSuccess();
    } catch (err) {
      const msg = extractErrorMessage(err, "Failed to save transaction");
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

      {/* Type */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-oliveink">
          Type
        </label>
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-ivorybg p-1">
          <button
            type="button"
            onClick={() => handleTypeChange("expense")}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              form.type === "expense"
                ? "bg-white text-rose-600 shadow-sm"
                : "text-oliveink/65 hover:text-oliveink"
            }`}
          >
            Expense
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange("income")}
            className={`rounded-lg py-2 text-sm font-semibold transition ${
              form.type === "income"
                ? "bg-limeglow text-oliveink shadow-sm"
                : "text-oliveink/65 hover:text-oliveink"
            }`}
          >
            Income
          </button>
        </div>
      </div>

      {/* Amount */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-oliveink">
          Amount ($)
        </label>
        <input
          type="number"
          step="0.01"
          min="0.01"
          required
          placeholder="0.00"
          value={form.amount}
          onChange={(e) => setForm({ ...form, amount: e.target.value })}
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

      {/* Description */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-oliveink">
          Description
        </label>
        <input
          type="text"
          required
          maxLength={120}
          placeholder="e.g. Whole Foods groceries or Monthly salary"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2.5 text-sm text-oliveink outline-none transition focus:border-oliveink focus:ring-2 focus:ring-limeglow"
        />
      </div>

      {/* Date & Payment Method */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-oliveink">
            Transaction Date
          </label>
          <input
            type="date"
            required
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2.5 text-sm text-oliveink outline-none transition focus:border-oliveink focus:ring-2 focus:ring-limeglow"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-oliveink">
            Payment Method
          </label>
          <select
            value={form.paymentMethod}
            onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
            className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2.5 text-sm text-oliveink outline-none transition focus:border-oliveink focus:ring-2 focus:ring-limeglow"
          >
            {PAYMENT_METHODS.map((pm) => (
              <option key={pm.value} value={pm.value}>
                {pm.label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </form>
  );
}
