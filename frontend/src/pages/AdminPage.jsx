import { useCallback, useEffect, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Receipt,
  Shield,
  Trash2,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import ConfirmModal from "../components/ConfirmModal";
import StatCard from "../components/StatCard";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { adminApi, extractErrorMessage } from "../services/api";
import { formatCurrency, formatDate } from "../utils/formatters";

export default function AdminPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [overviewRes, usersRes] = await Promise.all([
        adminApi.overview(),
        adminApi.users(),
      ]);
      setOverview(overviewRes);
      setUsers(usersRes);
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to load admin overview"), "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchAdminData();
  }, [fetchAdminData]);

  const handleToggleRole = async (targetUser) => {
    const nextRole = targetUser.role === "admin" ? "user" : "admin";
    try {
      await adminApi.updateRole(targetUser._id, nextRole);
      showToast(`${targetUser.name} is now ${nextRole}`);
      fetchAdminData();
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to update user role"), "error");
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminApi.deleteUser(deleteTarget._id);
      showToast("User and associated records deleted");
      setDeleteTarget(null);
      fetchAdminData();
    } catch (err) {
      showToast(extractErrorMessage(err, "Failed to delete user"), "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-oliveink">
          Admin Overview
        </h2>
        <p className="mt-1 text-sm text-oliveink/65">
          Platform-wide metrics, top expense categories, and user administration
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Users"
          value={loading ? "—" : String(overview?.totalUsers || 0)}
          subtitle="Registered accounts"
          icon={Users}
          accent="lime"
        />
        <StatCard
          title="Total Transactions"
          value={loading ? "—" : String(overview?.totalTransactions || 0)}
          subtitle="Across all users"
          icon={Receipt}
          accent="lime"
        />
        <StatCard
          title="Platform Income"
          value={loading ? "—" : formatCurrency(overview?.totalIncome || 0)}
          subtitle="Aggregate inflow"
          icon={ArrowUpRight}
          accent="lime"
        />
        <StatCard
          title="Platform Expenses"
          value={loading ? "—" : formatCurrency(overview?.totalExpenses || 0)}
          subtitle="Aggregate outflow"
          icon={ArrowDownRight}
          accent="rose"
        />
      </div>

      {/* Top Categories Chart */}
      <div className="rounded-2xl border border-oliveborder bg-white p-6 shadow-sm">
        <h3 className="text-base font-bold text-oliveink">
          Top Expense Categories Across Platform
        </h3>
        <div className="mt-4 h-64 w-full">
          {overview?.topCategories?.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={overview.topCategories}
                margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e7d5" vertical={false} />
                <XAxis
                  dataKey="_id"
                  tick={{ fill: "#5a6342", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#5a6342", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val) => formatCurrency(val)}
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    borderRadius: "12px",
                    border: "1px solid #e2e7d5",
                    color: "#283113",
                  }}
                />
                <Bar
                  dataKey="totalSpent"
                  name="Total Spent"
                  fill="#283113"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-oliveink/50">
              No expense category data yet
            </div>
          )}
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-hidden rounded-2xl border border-oliveborder bg-white shadow-sm">
        <div className="border-b border-oliveborder px-6 py-4">
          <h3 className="text-base font-bold text-oliveink">Users ({users.length})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-oliveborder bg-ivorybg text-xs font-semibold uppercase tracking-wider text-oliveink/65">
              <tr>
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Transactions</th>
                <th className="px-5 py-3.5">Volume</th>
                <th className="px-5 py-3.5">Joined</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-oliveborder">
              {users.map((u) => {
                const isSelf =
                  String(u._id) === String(currentUser?.id || currentUser?._id);
                return (
                  <tr key={u._id} className="hover:bg-ivorybg/80">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-oliveink">
                        {u.name}{" "}
                        {isSelf && (
                          <span className="text-xs text-oliveink/50">(You)</span>
                        )}
                      </p>
                      <p className="text-xs text-oliveink/60">{u.email}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                          u.role === "admin"
                            ? "border border-oliveink/15 bg-limeglow text-oliveink"
                            : "bg-ivorybg text-oliveink/80"
                        }`}
                      >
                        <Shield className="h-3 w-3" />
                        {u.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-oliveink/80">
                      {u.transactionCount}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-oliveink">
                      {formatCurrency(u.totalVolume)}
                    </td>
                    <td className="px-5 py-3.5 text-oliveink/60">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => handleToggleRole(u)}
                          className="rounded-lg border border-oliveborder bg-white px-2.5 py-1 text-xs font-semibold text-oliveink hover:bg-limeglow disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {u.role === "admin" ? "Demote" : "Make Admin"}
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => setDeleteTarget(u)}
                          className="rounded-lg p-1.5 text-oliveink/45 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={`Delete ${u.name}`}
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
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete User Account"
        message={`Delete "${deleteTarget?.name}" and all of their transactions, budgets, and categories? This cannot be undone.`}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteUser}
      />
    </div>
  );
}
