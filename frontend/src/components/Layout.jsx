import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ArrowLeftRight,
  Target,
  Tags,
  UserCog,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Plus,
  Wallet,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useDrawer } from "../contexts/DrawerContext";
import { resolveAssetUrl } from "../utils/formatters";
import CreateDrawer from "./drawers/CreateDrawer";

export default function Layout() {
  const { user, logout } = useAuth();
  const { openDrawer } = useDrawer();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
    { to: "/transactions", label: "Transactions", icon: ArrowLeftRight },
    { to: "/budgets", label: "Budgets", icon: Target },
    { to: "/categories", label: "Categories", icon: Tags },
    { to: "/profile", label: "Profile & Settings", icon: UserCog },
  ];

  if (user?.role === "admin") {
    navItems.push({ to: "/admin", label: "Admin Panel", icon: ShieldCheck });
  }

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const avatarUrl = resolveAssetUrl(user?.profilePicture);
  const initials = (user?.name || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const todayLabel = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between border-r border-oliveborder bg-white px-4 py-6 text-oliveink">
      <div>
        <div className="flex items-center justify-between px-2 pb-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-oliveink/15 bg-limeglow text-oliveink shadow-sm">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-base font-bold tracking-tight text-oliveink">
                FinPulse
              </span>
              <span className="block text-[11px] font-medium text-oliveink/60">
                Personal Finance
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-oliveink/60 hover:bg-ivorybg hover:text-oliveink lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-2 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-limeglow font-semibold text-oliveink shadow-sm"
                      : "text-oliveink/70 hover:bg-ivorybg hover:text-oliveink"
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-oliveborder pt-4">
        <div className="flex items-center gap-3 rounded-xl border border-oliveborder bg-ivorybg p-2.5">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={user?.name}
              className="h-9 w-9 rounded-full object-cover ring-2 ring-limeglow"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-oliveink text-xs font-bold text-limeglow">
              {initials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-oliveink">{user?.name}</p>
            <p className="truncate text-xs text-oliveink/60">{user?.email}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-oliveink/75 transition hover:bg-rose-50 hover:text-rose-700"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-ivorybg text-oliveink">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-oliveink/20 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-50 w-72 max-w-[80vw]">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-oliveborder bg-white/95 px-4 py-3.5 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-xl border border-oliveborder bg-white p-2 text-oliveink hover:bg-ivorybg lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-medium text-oliveink/55">{todayLabel}</p>
              <h1 className="text-sm font-semibold text-oliveink sm:text-base">
                Welcome back, {user?.name?.split(" ")[0]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user?.role === "admin" && (
              <span className="hidden rounded-full border border-oliveink/15 bg-limeglow px-3 py-1 text-xs font-semibold text-oliveink sm:inline-block">
                Admin
              </span>
            )}
            <button
              type="button"
              onClick={() => openDrawer("transaction")}
              className="inline-flex items-center gap-2 rounded-xl bg-oliveink px-4 py-2 text-sm font-semibold text-limeglow shadow-sm transition hover:bg-oliveink/90"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Add Transaction</span>
              <span className="sm:hidden">Add</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      <CreateDrawer />
    </div>
  );
}
