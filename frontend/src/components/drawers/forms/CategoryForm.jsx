import { useState } from "react";
import { useToast } from "../../../context/ToastContext";
import { categoryApi, extractErrorMessage } from "../../../services/api";
import { CATEGORY_ICON_OPTIONS, CategoryIcon } from "../../../utils/categoryIcons";

const COLOR_SWATCHES = [
  "#283113",
  "#658c1b",
  "#0ea5e9",
  "#6366f1",
  "#ec4899",
  "#f97316",
  "#eab308",
  "#ef4444",
  "#14b8a6",
  "#64748b",
];

export default function CategoryForm({
  formId,
  initialProps = {},
  submittingRef,
  onSubmittingChange,
  onSuccess,
}) {
  const { showToast } = useToast();
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    type: initialProps.type || "expense",
    icon: "Tag",
    color: "#283113",
    description: "",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current) return;
    setError("");

    if (!form.name.trim()) {
      setError("Please enter a category name");
      return;
    }

    onSubmittingChange(true);
    try {
      await categoryApi.create({
        name: form.name.trim(),
        type: form.type,
        icon: form.icon,
        color: form.color,
        description: form.description.trim(),
      });

      showToast(`Category "${form.name.trim()}" created`);
      window.dispatchEvent(new Event("finpulse:categories-changed"));
      onSuccess();
    } catch (err) {
      const msg = extractErrorMessage(err, "Failed to create category");
      setError(msg);
      showToast(msg, "error");
    } finally {
      onSubmittingChange(false);
    }
  };

  return (
    <form id={formId} onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Category Name */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-oliveink">
          Category Name
        </label>
        <input
          type="text"
          required
          maxLength={40}
          placeholder="e.g. Investments, Freelance, Pets"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2.5 text-sm text-oliveink outline-none transition focus:border-oliveink focus:ring-2 focus:ring-limeglow"
        />
      </div>

      {/* Type */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-oliveink">
          Type
        </label>
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-ivorybg p-1">
          <button
            type="button"
            onClick={() => setForm({ ...form, type: "expense" })}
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
            onClick={() => setForm({ ...form, type: "income" })}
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

      {/* Icon Selector */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-oliveink">
          Icon Selector
        </label>
        <div className="grid grid-cols-8 gap-2 rounded-xl border border-oliveborder bg-ivorybg p-2.5">
          {CATEGORY_ICON_OPTIONS.map((iconName) => {
            const active = form.icon === iconName;
            return (
              <button
                key={iconName}
                type="button"
                onClick={() => setForm({ ...form, icon: iconName })}
                title={iconName}
                aria-label={`Select ${iconName} icon`}
                className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
                  active
                    ? "bg-limeglow text-oliveink ring-2 ring-oliveink"
                    : "bg-white text-oliveink/70 hover:bg-white/80 hover:text-oliveink"
                }`}
              >
                <CategoryIcon name={iconName} className="h-4 w-4" />
              </button>
            );
          })}
        </div>
      </div>

      {/* Color Selector */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-oliveink">
          Color Selector
        </label>
        <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-oliveborder bg-white px-3.5 py-2.5">
          {COLOR_SWATCHES.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => setForm({ ...form, color: swatch })}
              className={`h-6 w-6 rounded-full transition ${
                form.color === swatch
                  ? "scale-110 ring-2 ring-oliveink ring-offset-2"
                  : "hover:scale-105"
              }`}
              style={{ backgroundColor: swatch }}
              aria-label={`Select color ${swatch}`}
            />
          ))}
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="mb-1.5 block text-sm font-medium text-oliveink">
          Description <span className="font-normal text-oliveink/50">(optional)</span>
        </label>
        <textarea
          rows={3}
          maxLength={240}
          placeholder="Describe what belongs in this category..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2 text-sm text-oliveink outline-none transition focus:border-oliveink focus:ring-2 focus:ring-limeglow"
        />
      </div>
    </form>
  );
}

