import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight,
  Loader2,
  Tags,
  Target,
  X,
} from "lucide-react";
import { useDrawer } from "../../contexts/DrawerContext";
import BudgetForm from "./forms/BudgetForm";
import CategoryForm from "./forms/CategoryForm";
import TransactionForm from "./forms/TransactionForm";

const ENTITY_META = {
  transaction: {
    title: "Add Transaction",
    editTitle: "Edit Transaction",
    subtitle: "Record an income or expense entry to your ledger",
    editSubtitle: "Update the details of your existing transaction",
    submitLabel: "Save Transaction",
    editSubmitLabel: "Save Changes",
    icon: ArrowLeftRight,
  },
  budget: {
    title: "Create Budget",
    editTitle: "Edit Budget",
    subtitle: "Set a monthly spending limit for a category",
    editSubtitle: "Adjust the spending limit or dates for this budget",
    submitLabel: "Save Budget",
    editSubmitLabel: "Save Changes",
    icon: Target,
  },
  category: {
    title: "Create Category",
    editTitle: "Create Category",
    subtitle: "Add a custom category with icon, color, and description",
    editSubtitle: "Add a custom category with icon, color, and description",
    submitLabel: "Save Category",
    editSubmitLabel: "Save Category",
    icon: Tags,
  },
};

export const DRAWER_FORM_ID = "finpulse-create-drawer-form";

export default function CreateDrawer() {
  const { isOpen, entityType, drawerProps, closeDrawer, switchEntity } = useDrawer();

  const [shouldRender, setShouldRender] = useState(isOpen);
  const [animateOpen, setAnimateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const setSubmittingSafe = useCallback((val) => {
    submittingRef.current = val;
    setSubmitting(val);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setSubmittingSafe(false);
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setAnimateOpen(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }

    setAnimateOpen(false);
    const timer = setTimeout(() => setShouldRender(false), 280);
    return () => clearTimeout(timer);
  }, [isOpen, setSubmittingSafe]);

  const handleClose = useCallback(() => {
    if (submittingRef.current) return;
    closeDrawer();
  }, [closeDrawer]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, handleClose]);

  if (!shouldRender) return null;

  const meta = ENTITY_META[entityType] || ENTITY_META.transaction;
  const HeaderIcon = meta.icon;
  const isEditing = Boolean(drawerProps?.editData?._id);

  const handleSuccess = () => {
    setSubmittingSafe(false);
    closeDrawer();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-drawer-title"
    >
      {/* Subtle Dark Backdrop */}
      <div
        onClick={handleClose}
        className={`fixed inset-0 bg-slate-900/35 backdrop-blur-[2px] transition-opacity duration-300 ${
          animateOpen ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Right-Side Full-Height Drawer */}
      <aside
        className={`relative z-10 flex h-full w-full flex-col bg-white text-oliveink shadow-2xl transition-transform duration-300 ease-out sm:w-[480px] sm:rounded-l-2xl ${
          animateOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Sticky Header */}
        <div className="shrink-0 border-b border-oliveborder bg-white px-6 py-4 sm:rounded-tl-2xl">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-oliveink/15 bg-limeglow text-oliveink">
                <HeaderIcon className="h-5 w-5" />
              </div>
              <div>
                <h2
                  id="create-drawer-title"
                  className="text-lg font-bold tracking-tight text-oliveink"
                >
                  {isEditing ? meta.editTitle : meta.title}
                </h2>
                <p className="text-xs text-oliveink/60">
                  {isEditing ? meta.editSubtitle : meta.subtitle}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-xl p-1.5 text-oliveink/55 transition hover:bg-ivorybg hover:text-oliveink disabled:opacity-40"
              aria-label="Close drawer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Entity Switcher (only in create mode) */}
          {!isEditing && (
            <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-xl bg-ivorybg p-1">
              {[
                { id: "transaction", label: "Transaction" },
                { id: "budget", label: "Budget" },
                { id: "category", label: "Category" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => switchEntity(tab.id)}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition disabled:opacity-60 ${
                    entityType === tab.id
                      ? "bg-limeglow text-oliveink shadow-sm"
                      : "text-oliveink/65 hover:text-oliveink"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Scrollable Form Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {entityType === "transaction" && (
            <TransactionForm
              key={drawerProps?.editData?._id || "new-tx"}
              formId={DRAWER_FORM_ID}
              initialProps={drawerProps}
              submittingRef={submittingRef}
              onSubmittingChange={setSubmittingSafe}
              onSuccess={handleSuccess}
            />
          )}
          {entityType === "budget" && (
            <BudgetForm
              key={drawerProps?.editData?._id || "new-budget"}
              formId={DRAWER_FORM_ID}
              initialProps={drawerProps}
              submittingRef={submittingRef}
              onSubmittingChange={setSubmittingSafe}
              onSuccess={handleSuccess}
            />
          )}
          {entityType === "category" && (
            <CategoryForm
              key="new-cat"
              formId={DRAWER_FORM_ID}
              initialProps={drawerProps}
              submittingRef={submittingRef}
              onSubmittingChange={setSubmittingSafe}
              onSuccess={handleSuccess}
            />
          )}
        </div>

        {/* Sticky Footer */}
        <div className="shrink-0 border-t border-oliveborder bg-white px-6 py-4 sm:rounded-bl-2xl">
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="rounded-xl border border-oliveborder bg-white px-4 py-2.5 text-sm font-medium text-oliveink transition hover:bg-ivorybg disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form={DRAWER_FORM_ID}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-oliveink px-5 py-2.5 text-sm font-semibold text-limeglow shadow-sm transition hover:bg-oliveink/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting
                ? "Saving..."
                : isEditing
                  ? meta.editSubmitLabel
                  : meta.submitLabel}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
