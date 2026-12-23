import { useCallback, useEffect, useState } from "react";
import { Plus, Tag, Trash2 } from "lucide-react";
import ConfirmModal from "../components/ConfirmModal";
import { useToast } from "../context/ToastContext";
import { useDrawer } from "../contexts/DrawerContext";
import { categoryApi, extractErrorMessage } from "../services/api";
import { CategoryIcon } from "../utils/categoryIcons";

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

export default function CategoriesPage() {
  const { showToast } = useToast();
  const { openDrawer } = useDrawer();
  const [defaultCategories, setDefaultCategories] = useState([]);
  const [customCategories, setCustomCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [type, setType] = useState("expense");
  const [color, setColor] = useState("#283113");
  const [creating, setCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await categoryApi.details();
      setDefaultCategories(res.defaultCategories || []);
      setCustomCategories(res.customCategories || []);
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to load categories"), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchCategories();
    const onChanged = () => fetchCategories();
    window.addEventListener("finpulse:categories-changed", onChanged);
    return () =>
      window.removeEventListener("finpulse:categories-changed", onChanged);
  }, [fetchCategories]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    try {
      await categoryApi.create({ name: name.trim(), type, color });
      showToast(`Category "${name.trim()}" added`);
      setName("");
      window.dispatchEvent(new Event("finpulse:categories-changed"));
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to create category"), "error");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await categoryApi.remove(deleteTarget._id);
      showToast("Custom category deleted");
      setDeleteTarget(null);
      window.dispatchEvent(new Event("finpulse:categories-changed"));
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to delete category"), "error");
    } finally {
      setDeleting(false);
    }
  };

  const typeBadge = (catType) => {
    if (catType === "income") return "bg-limeglow text-oliveink";
    if (catType === "expense") return "bg-rose-50 text-rose-700";
    return "bg-ivorybg text-oliveink border border-oliveborder";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-oliveink">
            Categories
          </h2>
          <p className="mt-1 text-sm text-oliveink/65">
            Organize income and expenses with built-in and custom categories
          </p>
        </div>

        <button
          type="button"
          onClick={() => openDrawer("category")}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-oliveink px-4 py-2.5 text-sm font-semibold text-limeglow shadow-sm transition hover:bg-oliveink/90"
        >
          <Plus className="h-4 w-4" />
          Create Category
        </button>
      </div>

      {/* Create Custom Category */}
      <div className="rounded-2xl border border-oliveborder bg-white p-6 shadow-sm">
        <h3 className="text-base font-bold text-oliveink">Add Custom Category</h3>
        <form
          onSubmit={handleCreate}
          className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-4 md:items-end"
        >
          <div>
            <label className="mb-1.5 block text-sm font-medium text-oliveink">
              Category Name
            </label>
            <input
              type="text"
              required
              maxLength={40}
              placeholder="e.g. Investments, Freelance, Pets"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2.5 text-sm text-oliveink outline-none focus:border-oliveink focus:ring-2 focus:ring-limeglow"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-oliveink">
              Type
            </label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-xl border border-oliveborder bg-white px-3.5 py-2.5 text-sm text-oliveink outline-none focus:border-oliveink"
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
              <option value="both">Both</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-oliveink">
              Color Tag
            </label>
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-oliveborder bg-white px-3 py-2">
              {COLOR_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setColor(swatch)}
                  className={`h-5 w-5 rounded-full transition ${
                    color === swatch ? "scale-125 ring-2 ring-oliveink ring-offset-1" : ""
                  }`}
                  style={{ backgroundColor: swatch }}
                  aria-label={`Select color ${swatch}`}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-oliveink px-5 py-2.5 text-sm font-semibold text-limeglow shadow-sm hover:bg-oliveink/90 disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {creating ? "Adding..." : "Create Category"}
          </button>
        </form>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center rounded-2xl border border-oliveborder bg-white">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-oliveink border-t-limeglow" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Custom Categories */}
          <div className="rounded-2xl border border-oliveborder bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-oliveink">
              Your Custom Categories ({customCategories.length})
            </h3>
            {customCategories.length === 0 ? (
              <div className="mt-4 flex h-36 flex-col items-center justify-center rounded-xl border border-dashed border-oliveborder p-4 text-center">
                <Tag className="h-7 w-7 text-oliveink/30" />
                <p className="mt-2 text-sm text-oliveink/60">
                  No custom categories yet. Add one above!
                </p>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-oliveborder">
                {customCategories.map((cat) => (
                  <div
                    key={cat._id}
                    className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                        style={{ backgroundColor: cat.color }}
                      >
                        <CategoryIcon name={cat.icon} className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-oliveink">
                            {cat.name}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${typeBadge(cat.type)}`}
                          >
                            {cat.type}
                          </span>
                        </div>
                        {cat.description && (
                          <p className="truncate text-xs text-oliveink/60">
                            {cat.description}
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(cat)}
                      className="rounded-lg p-1.5 text-oliveink/45 hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Delete ${cat.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Default Categories */}
          <div className="rounded-2xl border border-oliveborder bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-oliveink">
              Default Categories ({defaultCategories.length})
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {defaultCategories.map((cat) => (
                <div
                  key={cat.name}
                  className="flex items-center justify-between rounded-xl border border-oliveborder bg-ivorybg px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-white"
                      style={{ backgroundColor: cat.color }}
                    >
                      <CategoryIcon name={cat.icon} className="h-3.5 w-3.5" />
                    </div>
                    <span className="text-sm font-medium text-oliveink">
                      {cat.name}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${typeBadge(cat.type)}`}
                  >
                    {cat.type}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete Custom Category"
        message={`Delete "${deleteTarget?.name}"? Existing transactions keeping this label will not be deleted.`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
